import assert from "node:assert/strict";
import test from "node:test";

import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { LabelStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LabelStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileBreakContinueStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileBreakContinueStatement.ts";
import { ClassFileForStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileForStatement.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { LoopStatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LoopStatementMaker.ts";

class InspectableLoopStatementMaker extends LoopStatementMaker {
  public static runMakeInfiniteLoop(
    localVariableMaker: LocalVariableMaker,
    loopBasicBlock: BasicBlock,
    statements: Statements,
    subStatements: Statements,
  ): Statement {
    return this.makeInfiniteLoop(
      localVariableMaker,
      loopBasicBlock,
      statements,
      subStatements,
    );
  }
}

type RecordingMaker = LocalVariableMaker & {
  readonly changes: AbstractLocalVariable[];
};

function integer(lineNumber: number, value = 1): IntegerConstantExpression {
  return new IntegerConstantExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    value,
  );
}

function variable(name: string): PrimitiveLocalVariable {
  return new PrimitiveLocalVariable(1, 0, PrimitiveType.TYPE_INT, name);
}

function reference(
  lineNumber: number,
  offset: number,
  localVariable: AbstractLocalVariable,
): ClassFileLocalVariableReferenceExpression {
  return new ClassFileLocalVariableReferenceExpression(
    lineNumber,
    offset,
    localVariable,
  );
}

function assignment(
  lineNumber: number,
  offset: number,
  localVariable: AbstractLocalVariable,
): BinaryOperatorExpression {
  return new BinaryOperatorExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    reference(lineNumber, offset, localVariable),
    "=",
    integer(lineNumber, 0),
    16,
  );
}

function block(index: number, fromOffset: number, toOffset: number): BasicBlock {
  return new BasicBlock(
    null,
    index,
    BasicBlock.TYPE_STATEMENTS,
    fromOffset,
    toOffset,
    false,
  );
}

function loopBlock(
  index = 7,
  fromOffset = 10,
  toOffset = 40,
  continueOffset = 10,
  breakOffset = 40,
): BasicBlock {
  const loop = new BasicBlock(
    null,
    index,
    BasicBlock.TYPE_LOOP,
    fromOffset,
    toOffset,
    false,
  );
  loop.setSub1(block(index + 100, continueOffset, continueOffset + 1));
  loop.setNext(block(index + 200, breakOffset, breakOffset + 1));
  return loop;
}

function recordingMaker(): RecordingMaker {
  const changes: AbstractLocalVariable[] = [];
  return {
    changes,
    changeFrame(localVariable: AbstractLocalVariable): void {
      changes.push(localVariable);
    },
  } as unknown as RecordingMaker;
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("the protected conditionless helper removes only the shared trailing continue identity", () => {
  const sharedBody = new Statements(ContinueStatement.CONTINUE);
  const retainedContinue = new ContinueStatement(null);
  const retainedBody = new Statements(retainedContinue);

  const sharedResult = InspectableLoopStatementMaker.runMakeInfiniteLoop(
    recordingMaker(),
    loopBlock(),
    new Statements(),
    sharedBody,
  );
  const retainedResult = InspectableLoopStatementMaker.runMakeInfiniteLoop(
    recordingMaker(),
    loopBlock(),
    new Statements(),
    retainedBody,
  );

  assert.ok(sharedResult instanceof WhileStatement);
  assert.equal(sharedResult.getCondition(), BooleanExpression.TRUE);
  assert.equal(sharedResult.getStatements(), sharedBody);
  assert.equal(sharedBody.isEmpty(), true);

  assert.ok(retainedResult instanceof WhileStatement);
  assert.equal(retainedResult.getCondition(), BooleanExpression.TRUE);
  assert.equal(retainedResult.getStatements(), retainedBody);
  assert.deepEqual(retainedBody.toArray(), [retainedContinue]);
});

test("a single known-line expression becomes the update when matching init is extracted", () => {
  const initVariable = variable("init");
  const updateVariable = variable("update");
  const init = assignment(12, 4, initVariable);
  const update = reference(12, 20, updateVariable);
  const updateStatement = new ExpressionStatement(update);
  const outer = new Statements(new ExpressionStatement(init));
  const body = new Statements(updateStatement);
  const maker = recordingMaker();

  const result = InspectableLoopStatementMaker.runMakeInfiniteLoop(
    maker,
    loopBlock(),
    outer,
    body,
  );

  assert.ok(result instanceof ClassFileForStatement);
  assert.equal(result.getFromOffset(), 4);
  assert.equal(result.getToOffset(), 40);
  assert.equal(result.getInit(), init);
  assert.equal(result.getCondition(), null);
  assert.equal(result.getUpdate(), update);
  assert.equal(result.getStatements(), null);
  assert.equal(outer.isEmpty(), true);
  assert.deepEqual(body.toArray(), [updateStatement]);
  assert.deepEqual(maker.changes, [updateVariable]);
});

test("known-line multi-statement loops extract ordered updates before init and retain the body identity", () => {
  const initVariable = variable("init");
  const firstUpdateVariable = variable("firstUpdate");
  const secondUpdateVariable = variable("secondUpdate");
  const init = assignment(10, 4, initVariable);
  const firstBody = new ExpressionStatement(integer(20));
  const firstUpdate = reference(10, 30, firstUpdateVariable);
  const secondUpdate = reference(11, 40, secondUpdateVariable);
  const outer = new Statements(new ExpressionStatement(init));
  const body = new Statements(
    firstBody,
    new ExpressionStatement(firstUpdate),
    new ExpressionStatement(secondUpdate),
  );
  const maker = recordingMaker();

  const result = InspectableLoopStatementMaker.runMakeInfiniteLoop(
    maker,
    loopBlock(),
    outer,
    body,
  );

  assert.ok(result instanceof ClassFileForStatement);
  assert.equal(result.getFromOffset(), 4);
  assert.equal(result.getToOffset(), 40);
  assert.equal(result.getInit(), init);
  assert.equal(result.getCondition(), null);
  assert.ok(result.getUpdate() instanceof Expressions);
  assert.deepEqual((result.getUpdate() as Expressions).toArray(), [
    firstUpdate,
    secondUpdate,
  ]);
  assert.equal(result.getStatements(), body);
  assert.deepEqual(body.toArray(), [firstBody]);
  assert.equal(outer.isEmpty(), true);
  assert.deepEqual(maker.changes, [firstUpdateVariable, secondUpdateVariable]);
});

test("unknown-line loops use the classic-for identity pattern and normalize only the true singleton", () => {
  const localVariable = variable("index");
  const init = assignment(1, 4, localVariable);
  const updateReference = reference(2, 8, localVariable);
  const preUpdate = new PreOperatorExpression(2, "++", updateReference);
  const firstBody = new ExpressionStatement(integer(-1));
  const outer = new Statements(new ExpressionStatement(init));
  const body = new Statements(firstBody, new ExpressionStatement(preUpdate));
  const maker = recordingMaker();

  const result = InspectableLoopStatementMaker.runMakeInfiniteLoop(
    maker,
    loopBlock(),
    outer,
    body,
  );

  assert.ok(result instanceof ClassFileForStatement);
  assert.equal(result.getFromOffset(), 4);
  assert.equal(result.getInit(), init);
  assert.equal(result.getCondition(), null);
  const update = result.getUpdate();
  assert.ok(update instanceof PostOperatorExpression);
  assert.notEqual(update, preUpdate);
  assert.equal(update.getExpression(), updateReference);
  assert.equal(update.getOperator(), "++");
  assert.equal(result.getStatements(), body);
  assert.equal(outer.isEmpty(), true);
  assert.deepEqual(body.toArray(), [firstBody]);
  assert.deepEqual(maker.changes, [localVariable]);
});

test("unknown-line identity mismatch falls back to while true without mutation", () => {
  const initVariable = variable("init");
  const updateVariable = variable("update");
  const init = assignment(1, 4, initVariable);
  const update = new PostOperatorExpression(
    2,
    reference(2, 8, updateVariable),
    "++",
  );
  const firstBody = new ExpressionStatement(integer(-1));
  const updateStatement = new ExpressionStatement(update);
  const outer = new Statements(new ExpressionStatement(init));
  const body = new Statements(firstBody, updateStatement);

  const result = InspectableLoopStatementMaker.runMakeInfiniteLoop(
    recordingMaker(),
    loopBlock(),
    outer,
    body,
  );

  assert.ok(result instanceof WhileStatement);
  assert.equal(result.getCondition(), BooleanExpression.TRUE);
  assert.equal(result.getStatements(), body);
  assert.equal(outer.size(), 1);
  assert.deepEqual(body.toArray(), [firstBody, updateStatement]);
});

test("the public overload recursively removes trailing continues before applying continue and fallback-break labels", () => {
  const retainedBody = new ExpressionStatement(integer(20));
  const body = new Statements(
    retainedBody,
    ContinueStatement.CONTINUE,
    ContinueStatement.CONTINUE,
  );
  const continueJump = new ClassFileBreakContinueStatement(30, 20);
  const breakJump = new ClassFileBreakContinueStatement(40, 90);
  const jumps = new Statements(continueJump, breakJump);

  const result = LoopStatementMaker.makeLoop(
    recordingMaker(),
    loopBlock(7, 5, 90, 20, 0),
    new Statements(),
    body,
    jumps,
  );

  assert.ok(result instanceof LabelStatement);
  assert.equal(result.getLabel(), "label7");
  const loop = result.getStatement();
  assert.ok(loop instanceof WhileStatement);
  assert.equal(loop.getCondition(), BooleanExpression.TRUE);
  assert.equal(loop.getStatements(), body);
  assert.deepEqual(body.toArray(), [retainedBody]);

  assert.ok(continueJump.getStatement() instanceof ContinueStatement);
  assert.equal(
    (continueJump.getStatement() as ContinueStatement).getLabel(),
    "label7",
  );
  assert.ok(breakJump.getStatement() instanceof BreakStatement);
  assert.equal((breakJump.getStatement() as BreakStatement).getLabel(), "label7");
  assert.equal(jumps.isEmpty(), true);
});

test("conditionless paths preserve Java null failure and partial-mutation timing", () => {
  assert.equal(
    errorName(() =>
      InspectableLoopStatementMaker.runMakeInfiniteLoop(
        recordingMaker(),
        loopBlock(),
        new Statements(),
        null as unknown as Statements,
      ),
    ),
    "NullPointerException",
  );

  const partialInit = assignment(12, 4, variable("partial"));
  const partialOuter = new Statements(new ExpressionStatement(partialInit));
  const partialBody = new Statements(
    new ExpressionStatement(null as unknown as Expression),
  );
  assert.equal(
    errorName(() =>
      InspectableLoopStatementMaker.runMakeInfiniteLoop(
        recordingMaker(),
        loopBlock(),
        partialOuter,
        partialBody,
      ),
    ),
    "NullPointerException",
  );
  assert.equal(partialOuter.size(), 1);

  const publicBody = new Statements(ContinueStatement.CONTINUE);
  assert.equal(
    errorName(() =>
      LoopStatementMaker.makeLoop(
        recordingMaker(),
        null as unknown as BasicBlock,
        new Statements(),
        publicBody,
        new Statements(),
      ),
    ),
    "NullPointerException",
  );
  assert.equal(publicBody.isEmpty(), true);
});
