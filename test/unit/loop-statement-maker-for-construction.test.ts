import assert from "node:assert/strict";
import test from "node:test";

import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileForStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileForStatement.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { LoopStatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LoopStatementMaker.ts";

class InspectableLoopStatementMaker extends LoopStatementMaker {
  public static runExtractInit(
    statements: Statements,
    lineNumber: number,
  ): BaseExpression | null {
    return this.extractInit(statements, lineNumber);
  }

  public static runExtractUpdate(
    statements: Statements,
    firstLineNumber: number,
  ): Expressions {
    return this.extractUpdate(statements, firstLineNumber);
  }

  public static runCreateForStatementWithoutLineNumber(
    localVariableMaker: LocalVariableMaker,
    basicBlock: BasicBlock,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements | null,
  ): Statement {
    return this.createForStatementWithoutLineNumber(
      localVariableMaker,
      basicBlock,
      statements,
      condition,
      subStatements,
    );
  }

  public static runNewClassFileForStatement(
    localVariableMaker: LocalVariableMaker,
    fromOffset: number,
    toOffset: number,
    init: BaseExpression | null,
    condition: Expression | null,
    update: BaseExpression | null,
    statements: BaseStatement | null,
  ): ClassFileForStatement {
    return this.newClassFileForStatement(
      localVariableMaker,
      fromOffset,
      toOffset,
      init,
      condition,
      update,
      statements,
    );
  }
}

function integer(lineNumber: number, value: number): IntegerConstantExpression {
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
    integer(lineNumber, 1),
    "=",
    integer(rightLineNumber, 2),
    16,
  );
}

function variable(name: string, offset = 0): PrimitiveLocalVariable {
  return new PrimitiveLocalVariable(
    1,
    offset,
    PrimitiveType.TYPE_INT,
    name,
  );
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

function basicBlock(fromOffset: number, toOffset: number): BasicBlock {
  return {
    getFromOffset: () => fromOffset,
    getToOffset: () => toOffset,
  } as unknown as BasicBlock;
}

function recordingMaker(changes: AbstractLocalVariable[]): LocalVariableMaker {
  return {
    changeFrame(localVariable: AbstractLocalVariable): void {
      changes.push(localVariable);
    },
  } as unknown as LocalVariableMaker;
}

test("extractInit removes only the matching binary-assignment tail in source order", () => {
  const prefix = new ExpressionStatement(integer(9, 0));
  const first = binary(10);
  const second = binary(10);
  const statements = new Statements(
    prefix,
    new ExpressionStatement(first),
    new ExpressionStatement(second),
  );

  const init = InspectableLoopStatementMaker.runExtractInit(statements, 10);

  assert.ok(init instanceof Expressions);
  assert.deepEqual(init.toArray(), [first, second]);
  assert.deepEqual(statements.toArray(), [prefix]);

  const wrongRightLine = binary(10, 0);
  const retained = new Statements(new ExpressionStatement(wrongRightLine));
  assert.equal(
    InspectableLoopStatementMaker.runExtractInit(retained, 10),
    null,
  );
  assert.deepEqual(retained.toArray(), [retained.getFirst()]);
  assert.equal(
    InspectableLoopStatementMaker.runExtractInit(retained, 0),
    null,
  );
});

test("extractInit clears a single matching statement and returns its expression identity", () => {
  const expression = binary(12);
  const statements = new Statements(new ExpressionStatement(expression));

  assert.equal(
    InspectableLoopStatementMaker.runExtractInit(statements, 12),
    expression,
  );
  assert.equal(statements.isEmpty(), true);
});

test("extractInit preserves Java's lazy null dereference for non-positive line numbers", () => {
  assert.equal(
    InspectableLoopStatementMaker.runExtractInit(
      null as unknown as Statements,
      0,
    ),
    null,
  );
});

test("extractUpdate removes the trailing earlier-line expressions and restores source order", () => {
  const prefix = new ExpressionStatement(integer(20, 0));
  const first = integer(8, 1);
  const second = integer(9, 2);
  const statements = new Statements(
    prefix,
    new ExpressionStatement(first),
    new ExpressionStatement(second),
  );

  const update = InspectableLoopStatementMaker.runExtractUpdate(statements, 10);

  assert.deepEqual(update.toArray(), [first, second]);
  assert.deepEqual(statements.toArray(), [prefix]);
});

test("createForStatementWithoutLineNumber recognizes assignment and pre-operator updates by local-variable identity", () => {
  const localVariable = variable("index");
  const init = assignment(1, 4, localVariable);
  const updateReference = reference(2, 8, localVariable);
  const preUpdate = new PreOperatorExpression(2, "++", updateReference);
  const statements = new Statements(new ExpressionStatement(init));
  const body = new Statements(new ExpressionStatement(preUpdate));
  const changes: AbstractLocalVariable[] = [];

  const result =
    InspectableLoopStatementMaker.runCreateForStatementWithoutLineNumber(
      recordingMaker(changes),
      basicBlock(6, 20),
      statements,
      BooleanExpression.TRUE,
      body,
    );

  assert.ok(result instanceof ClassFileForStatement);
  assert.equal(result.getFromOffset(), 4);
  assert.equal(result.getToOffset(), 20);
  assert.equal(result.getInit(), init);
  assert.equal(result.getCondition(), null);
  const update = result.getUpdate();
  assert.ok(update instanceof PostOperatorExpression);
  assert.notEqual(update, preUpdate);
  assert.equal(update.getLineNumber(), 2);
  assert.equal(update.getExpression(), updateReference);
  assert.equal(update.getOperator(), "++");
  assert.equal(result.getStatements(), body);
  assert.equal(statements.isEmpty(), true);
  assert.equal(body.isEmpty(), true);
  assert.deepEqual(changes, [localVariable]);
});

test("createForStatementWithoutLineNumber preserves matching binary and post-operator updates", () => {
  for (const kind of ["binary", "post"] as const) {
    const localVariable = variable(kind);
    const init = assignment(1, 4, localVariable);
    const update =
      kind === "binary"
        ? assignment(2, 8, localVariable)
        : new PostOperatorExpression(
            2,
            reference(2, 8, localVariable),
            "++",
          );
    const statements = new Statements(new ExpressionStatement(init));
    const body = new Statements(new ExpressionStatement(update));

    const result =
      InspectableLoopStatementMaker.runCreateForStatementWithoutLineNumber(
        recordingMaker([]),
        basicBlock(6, 20),
        statements,
        BooleanExpression.TRUE,
        body,
      );

    assert.ok(result instanceof ClassFileForStatement);
    assert.equal(result.getUpdate(), update);
    assert.equal(statements.isEmpty(), true);
    assert.equal(body.isEmpty(), true);
  }
});

test("createForStatementWithoutLineNumber retains lists and returns while on a mismatched update variable", () => {
  const initVariable = variable("index");
  const updateVariable = variable("other");
  const init = assignment(1, 4, initVariable);
  const update = new PostOperatorExpression(
    2,
    reference(2, 8, updateVariable),
    "++",
  );
  const initStatement = new ExpressionStatement(init);
  const updateStatement = new ExpressionStatement(update);
  const statements = new Statements(initStatement);
  const body = new Statements(updateStatement);
  const condition = new BooleanExpression(3, true);

  const result =
    InspectableLoopStatementMaker.runCreateForStatementWithoutLineNumber(
      recordingMaker([]),
      basicBlock(6, 20),
      statements,
      condition,
      body,
    );

  assert.ok(result instanceof WhileStatement);
  assert.equal(result.getCondition(), condition);
  assert.equal(result.getStatements(), body);
  assert.deepEqual(statements.toArray(), [initStatement]);
  assert.deepEqual(body.toArray(), [updateStatement]);
});

test("createForStatementWithoutLineNumber does not inspect a null body without a local init candidate", () => {
  const emptyResult =
    InspectableLoopStatementMaker.runCreateForStatementWithoutLineNumber(
      recordingMaker([]),
      basicBlock(0, 1),
      new Statements(),
      BooleanExpression.TRUE,
      null,
    );
  assert.ok(emptyResult instanceof WhileStatement);
  assert.equal(emptyResult.getStatements(), null);

  const nonLocalInit = binary(1);
  const nonLocalResult =
    InspectableLoopStatementMaker.runCreateForStatementWithoutLineNumber(
      recordingMaker([]),
      basicBlock(0, 1),
      new Statements(new ExpressionStatement(nonLocalInit)),
      null,
      null,
    );
  assert.ok(nonLocalResult instanceof WhileStatement);
  assert.equal(nonLocalResult.getCondition(), null);
  assert.equal(nonLocalResult.getStatements(), null);
});

test("newClassFileForStatement expands the source range and changes condition before update frames", () => {
  const initVariable = variable("init");
  const conditionVariable = variable("condition");
  const updateVariable = variable("update");
  const high = reference(1, 30, initVariable);
  const low = reference(1, 10, initVariable);
  const init = new Expressions(high, low);
  const condition = reference(2, 40, conditionVariable);
  const update = reference(3, 50, updateVariable);
  const body = new Statements();
  const changes: AbstractLocalVariable[] = [];

  const result = InspectableLoopStatementMaker.runNewClassFileForStatement(
    recordingMaker(changes),
    20,
    60,
    init,
    condition,
    update,
    body,
  );

  assert.equal(result.getFromOffset(), 10);
  assert.equal(result.getToOffset(), 60);
  assert.equal(result.getInit(), init);
  assert.equal(result.getCondition(), condition);
  assert.equal(result.getUpdate(), update);
  assert.equal(result.getStatements(), body);
  assert.deepEqual(changes, [conditionVariable, updateVariable]);
});
