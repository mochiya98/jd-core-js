import assert from "node:assert/strict";
import test from "node:test";

import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { AssertStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/AssertStatement.ts";
import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { LambdaExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LambdaExpressionStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { ThrowStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ThrowStatement.ts";

class MutableBooleanExpression extends BooleanExpression {
  public constructor(lineNumber: number, value: boolean) {
    super(lineNumber, value);
  }

  public setLineNumber(lineNumber: number): void {
    this.lineNumber = lineNumber | 0;
  }
}

class RecordingVisitor extends AbstractNopStatementVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitAssertStatement(statement: AssertStatement): void {
    this.calls.push(["assert", statement]);
  }

  public override visitExpressionStatement(statement: ExpressionStatement): void {
    this.calls.push(["expression", statement]);
  }

  public override visitLambdaExpressionStatement(
    statement: LambdaExpressionStatement,
  ): void {
    this.calls.push(["lambda", statement]);
  }

  public override visitReturnExpressionStatement(
    statement: ReturnExpressionStatement,
  ): void {
    this.calls.push(["returnExpression", statement]);
  }

  public override visitThrowStatement(statement: ThrowStatement): void {
    this.calls.push(["throw", statement]);
  }
}

function assertSingleNode(statement: Statement): void {
  const iterator = statement.iterator();

  assert.equal(statement.size(), 1);
  assert.equal(statement.getFirst(), statement);
  assert.equal(statement.getLast(), statement);
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), statement);
  assert.equal(iterator.hasNext(), false);
}

function assertThrowsNamed(
  action: () => unknown,
  expectedName: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, expectedName);
    return true;
  });
}

test("expression-bearing terminal statements preserve identity, mutation, predicates, lines, and text", () => {
  const condition = new MutableBooleanExpression(11, true);
  const message = new MutableBooleanExpression(12, false);
  const replacement = new MutableBooleanExpression(13, true);

  const assertStatement = new AssertStatement(condition, message);
  assert.equal(assertStatement.getCondition(), condition);
  assert.equal(assertStatement.getMessage(), message);
  assertStatement.setCondition(replacement);
  assert.equal(assertStatement.getCondition(), replacement);
  assert.equal(assertStatement.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(assertStatement.isExpressionStatement(), false);
  assert.equal(assertStatement.isReturnExpressionStatement(), false);
  assert.equal(assertStatement.isThrowStatement(), false);

  const expressionStatement = new ExpressionStatement(condition);
  assert.equal(expressionStatement.getExpression(), condition);
  expressionStatement.setExpression(replacement);
  assert.equal(expressionStatement.getExpression(), replacement);
  assert.equal(expressionStatement.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(expressionStatement.isExpressionStatement(), true);
  assert.equal(
    expressionStatement.toString(),
    "ExpressionStatement{BooleanExpression{true}}",
  );

  const lambdaStatement = new LambdaExpressionStatement(condition);
  assert.equal(lambdaStatement.getExpression(), condition);
  lambdaStatement.setExpression(replacement);
  assert.equal(lambdaStatement.getExpression(), replacement);
  assert.equal(lambdaStatement.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(lambdaStatement.isLambdaExpressionStatement(), true);
  assert.equal(
    lambdaStatement.toString(),
    "LambdaExpressionStatement{BooleanExpression{true}}",
  );

  const capturedLineStatement = new ReturnExpressionStatement(condition);
  assert.equal(capturedLineStatement.getLineNumber(), 11);
  condition.setLineNumber(21);
  assert.equal(capturedLineStatement.getLineNumber(), 11);
  assert.equal(capturedLineStatement.getExpression(), condition);
  assert.equal(
    capturedLineStatement.getGenericExpression<MutableBooleanExpression>(),
    condition,
  );
  capturedLineStatement.setExpression(replacement);
  assert.equal(capturedLineStatement.getExpression(), replacement);
  assert.equal(capturedLineStatement.isReturnExpressionStatement(), true);
  assert.equal(
    capturedLineStatement.toString(),
    "ReturnExpressionStatement{return BooleanExpression{true}}",
  );

  const explicitLineStatement = new ReturnExpressionStatement(
    0x80000000,
    condition,
  );
  assert.equal(explicitLineStatement.getLineNumber(), -2147483648);
  explicitLineStatement.setLineNumber(0xffffffff);
  assert.equal(explicitLineStatement.getLineNumber(), -1);

  const throwStatement = new ThrowStatement(condition);
  assert.equal(throwStatement.getExpression(), condition);
  throwStatement.setExpression(replacement);
  assert.equal(throwStatement.getExpression(), replacement);
  assert.equal(throwStatement.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(throwStatement.isThrowStatement(), true);
  assert.equal(
    throwStatement.toString(),
    "ThrowStatement{throw BooleanExpression{true}}",
  );

  for (const statement of [
    assertStatement,
    expressionStatement,
    lambdaStatement,
    capturedLineStatement,
    throwStatement,
  ]) {
    assertSingleNode(statement);
  }
});

test("expression-bearing terminal statements preserve disabled-assertion null behavior and failure timing", () => {
  const nullAssert = new AssertStatement(null, null);
  assert.equal(nullAssert.getCondition(), null);
  assert.equal(nullAssert.getMessage(), null);
  nullAssert.setCondition(null);
  assert.equal(nullAssert.getCondition(), null);

  const nullExpression = new ExpressionStatement(null);
  assert.equal(nullExpression.getExpression(), null);
  nullExpression.setExpression(null);
  assert.equal(nullExpression.getExpression(), null);
  assertThrowsNamed(() => nullExpression.toString(), "NullPointerException");

  const nullLambda = new LambdaExpressionStatement(null);
  assert.equal(nullLambda.getExpression(), null);
  nullLambda.setExpression(null);
  assert.equal(nullLambda.getExpression(), null);
  assert.equal(nullLambda.toString(), "LambdaExpressionStatement{null}");

  assertThrowsNamed(
    () => new ReturnExpressionStatement(null),
    "NullPointerException",
  );
  const nullReturn = new ReturnExpressionStatement(7, null);
  assert.equal(nullReturn.getExpression(), null);
  assert.equal(nullReturn.getGenericExpression(), null);
  nullReturn.setExpression(null);
  assert.equal(nullReturn.getExpression(), null);
  assert.equal(
    nullReturn.toString(),
    "ReturnExpressionStatement{return null}",
  );

  const nullThrow = new ThrowStatement(null);
  assert.equal(nullThrow.getExpression(), null);
  nullThrow.setExpression(null);
  assert.equal(nullThrow.getExpression(), null);
  assert.equal(nullThrow.toString(), "ThrowStatement{throw null}");
});

test("expression-bearing terminal statements dispatch to distinct visitor methods", () => {
  const expression = new BooleanExpression(3, true);
  const statements = [
    new AssertStatement(expression, null),
    new ExpressionStatement(expression),
    new LambdaExpressionStatement(expression),
    new ReturnExpressionStatement(expression),
    new ThrowStatement(expression),
  ] as const;
  const visitor = new RecordingVisitor();

  for (const statement of statements) {
    statement.accept(visitor);
  }

  assert.deepEqual(visitor.calls, [
    ["assert", statements[0]],
    ["expression", statements[1]],
    ["lambda", statements[2]],
    ["returnExpression", statements[3]],
    ["throw", statements[4]],
  ]);
});
