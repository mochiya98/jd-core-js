import assert from "node:assert/strict";
import test from "node:test";

import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { LabelStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LabelStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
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
  public static runMakeConditionLoop(
    majorVersion: number,
    typeBounds: Map<string, BaseType>,
    localVariableMaker: LocalVariableMaker,
    loopBasicBlock: BasicBlock,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements,
  ): Statement {
    return this.makeConditionLoop(
      majorVersion,
      typeBounds,
      localVariableMaker,
      loopBasicBlock,
      statements,
      condition,
      subStatements,
    );
  }
}

function integer(lineNumber: number, value = 1): IntegerConstantExpression {
  return new IntegerConstantExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    value,
  );
}

function binary(
  lineNumber: number,
  rightLineNumber = lineNumber,
): BinaryOperatorExpression {
  return new BinaryOperatorExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    integer(lineNumber),
    "=",
    integer(rightLineNumber, 2),
    16,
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

function block(
  index: number,
  fromOffset: number,
  toOffset: number,
): BasicBlock {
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

function recordingMaker(changes: AbstractLocalVariable[]): LocalVariableMaker {
  return {
    changeFrame(localVariable: AbstractLocalVariable): void {
      changes.push(localVariable);
    },
  } as unknown as LocalVariableMaker;
}

function makeConditionLoop(
  localVariableMaker: LocalVariableMaker,
  loopBasicBlock: BasicBlock,
  statements: Statements,
  condition: Expression | null,
  subStatements: Statements,
): Statement {
  return InspectableLoopStatementMaker.runMakeConditionLoop(
    48,
    new Map(),
    localVariableMaker,
    loopBasicBlock,
    statements,
    condition,
    subStatements,
  );
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("condition-bearing makeLoop removes trailing continues before retaining a while", () => {
  const condition = integer(12);
  const bodyStatement = new ExpressionStatement(integer(20));
  const body = new Statements(
    bodyStatement,
    ContinueStatement.CONTINUE,
    ContinueStatement.CONTINUE,
  );

  const result = makeConditionLoop(
    recordingMaker([]),
    loopBlock(),
    new Statements(),
    condition,
    body,
  );

  assert.ok(result instanceof WhileStatement);
  assert.equal(result.getCondition(), condition);
  assert.equal(result.getStatements(), body);
  assert.deepEqual(body.toArray(), [bodyStatement]);
});

test("known-line empty bodies become classic for statements only when init is extracted", () => {
  const condition = integer(12);
  const init = binary(12);
  const outer = new Statements(new ExpressionStatement(init));
  const body = new Statements();

  const result = makeConditionLoop(
    recordingMaker([]),
    loopBlock(),
    outer,
    condition,
    body,
  );

  assert.ok(result instanceof ClassFileForStatement);
  assert.equal(result.getInit(), init);
  assert.equal(result.getCondition(), condition);
  assert.equal(result.getUpdate(), null);
  assert.equal(result.getStatements(), null);
  assert.equal(outer.isEmpty(), true);
  assert.equal(body.isEmpty(), true);
});

test("a same-line single body expression becomes the update without removing the source body", () => {
  const conditionVariable = variable("condition");
  const updateVariable = variable("update");
  const condition = reference(12, 20, conditionVariable);
  const update = reference(12, 30, updateVariable);
  const updateStatement = new ExpressionStatement(update);
  const body = new Statements(updateStatement);
  const changes: AbstractLocalVariable[] = [];

  const result = makeConditionLoop(
    recordingMaker(changes),
    loopBlock(),
    new Statements(),
    condition,
    body,
  );

  assert.ok(result instanceof ClassFileForStatement);
  assert.equal(result.getInit(), null);
  assert.equal(result.getCondition(), condition);
  assert.equal(result.getUpdate(), update);
  assert.equal(result.getStatements(), null);
  assert.deepEqual(body.toArray(), [updateStatement]);
  assert.deepEqual(changes, [conditionVariable, updateVariable]);
});

test("a different-line single statement becomes the body when an init exists", () => {
  const condition = integer(12);
  const init = binary(12);
  const bodyStatement = new ExpressionStatement(integer(13));
  const outer = new Statements(new ExpressionStatement(init));
  const body = new Statements(bodyStatement);

  const result = makeConditionLoop(
    recordingMaker([]),
    loopBlock(),
    outer,
    condition,
    body,
  );

  assert.ok(result instanceof ClassFileForStatement);
  assert.equal(result.getInit(), init);
  assert.equal(result.getCondition(), condition);
  assert.equal(result.getUpdate(), null);
  assert.equal(result.getStatements(), bodyStatement);
  assert.equal(outer.isEmpty(), true);
  assert.deepEqual(body.toArray(), [bodyStatement]);
});

test("multi-statement bodies use the first nested line before extracting init and updates", () => {
  const initVariable = variable("init");
  const conditionVariable = variable("condition");
  const firstUpdateVariable = variable("firstUpdate");
  const secondUpdateVariable = variable("secondUpdate");
  const init = assignment(15, 4, initVariable);
  const condition = reference(15, 20, conditionVariable);
  const firstBody = new ExpressionStatement(integer(20));
  const firstUpdate = reference(10, 30, firstUpdateVariable);
  const secondUpdate = reference(11, 40, secondUpdateVariable);
  const outer = new Statements(new ExpressionStatement(init));
  const body = new Statements(
    firstBody,
    new ExpressionStatement(firstUpdate),
    new ExpressionStatement(secondUpdate),
  );
  const changes: AbstractLocalVariable[] = [];

  const result = makeConditionLoop(
    recordingMaker(changes),
    loopBlock(),
    outer,
    condition,
    body,
  );

  assert.ok(result instanceof ClassFileForStatement);
  assert.equal(result.getFromOffset(), 4);
  assert.equal(result.getToOffset(), 40);
  assert.equal(result.getInit(), init);
  assert.equal(result.getCondition(), condition);
  const update = result.getUpdate();
  assert.ok(update instanceof Expressions);
  assert.deepEqual(update.toArray(), [firstUpdate, secondUpdate]);
  assert.equal(result.getStatements(), body);
  assert.deepEqual(body.toArray(), [firstBody]);
  assert.equal(outer.isEmpty(), true);
  assert.deepEqual(changes, [
    conditionVariable,
    firstUpdateVariable,
    secondUpdateVariable,
  ]);
});

test("unknown-line conditions delegate to the identity-based classic-for recovery", () => {
  const localVariable = variable("index");
  const init = assignment(1, 4, localVariable);
  const updateReference = reference(2, 8, localVariable);
  const preUpdate = new PreOperatorExpression(2, "++", updateReference);
  const outer = new Statements(new ExpressionStatement(init));
  const body = new Statements(new ExpressionStatement(preUpdate));
  const changes: AbstractLocalVariable[] = [];

  const result = makeConditionLoop(
    recordingMaker(changes),
    loopBlock(),
    outer,
    BooleanExpression.TRUE,
    body,
  );

  assert.ok(result instanceof ClassFileForStatement);
  assert.equal(result.getInit(), init);
  assert.equal(result.getCondition(), null);
  const update = result.getUpdate();
  assert.ok(update instanceof PostOperatorExpression);
  assert.notEqual(update, preUpdate);
  assert.equal(update.getExpression(), updateReference);
  assert.equal(result.getStatements(), body);
  assert.equal(outer.isEmpty(), true);
  assert.equal(body.isEmpty(), true);
  assert.deepEqual(changes, [localVariable]);
});

test("the public overload applies fallback break offsets and loop labels after reconstruction", () => {
  const condition = integer(12);
  const body = new Statements();
  const jump = new ClassFileBreakContinueStatement(5, 10);
  const jumps = new Statements(jump);

  const result = LoopStatementMaker.makeLoop(
    48,
    new Map(),
    recordingMaker([]),
    loopBlock(7, 10, 40, 10, 0),
    new Statements(),
    condition,
    body,
    jumps,
  );

  assert.ok(result instanceof LabelStatement);
  assert.equal(result.getLabel(), "label7");
  const loop = result.getStatement();
  assert.ok(loop instanceof WhileStatement);
  assert.equal(loop.getCondition(), condition);
  assert.equal(loop.getStatements(), body);
  const replacement = jump.getStatement();
  assert.ok(replacement instanceof ContinueStatement);
  assert.equal(replacement.getLabel(), "label7");
  assert.equal(jumps.isEmpty(), true);
});

test("condition-bearing makeLoop preserves Java null and partial-mutation timing", () => {
  assert.equal(
    errorName(() =>
      makeConditionLoop(
        recordingMaker([]),
        loopBlock(),
        new Statements(),
        integer(12),
        null as unknown as Statements,
      ),
    ),
    "NullPointerException",
  );

  const init = binary(12);
  const outer = new Statements(new ExpressionStatement(init));
  const nullBody = new Statements(
    new ExpressionStatement(null as unknown as Expression),
  );
  assert.equal(
    errorName(() =>
      makeConditionLoop(
        recordingMaker([]),
        loopBlock(),
        outer,
        integer(12),
        nullBody,
      ),
    ),
    "NullPointerException",
  );
  assert.equal(outer.isEmpty(), true);

  const publicBody = new Statements(ContinueStatement.CONTINUE);
  assert.equal(
    errorName(() =>
      LoopStatementMaker.makeLoop(
        48,
        null as unknown as Map<string, BaseType>,
        recordingMaker([]),
        null as unknown as BasicBlock,
        new Statements(),
        integer(12),
        publicBody,
        new Statements(),
      ),
    ),
    "NullPointerException",
  );
  assert.equal(publicBody.isEmpty(), true);
});
