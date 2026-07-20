import assert from "node:assert/strict";
import test from "node:test";

import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class RecordingVisitor extends AbstractNopStatementVisitor {
  public value: unknown = null;

  public override visitNoStatement(statement: Statement): void {
    this.value = statement;
  }
}

const predicateNames = [
  "isBreakStatement",
  "isContinueStatement",
  "isExpressionStatement",
  "isForStatement",
  "isIfStatement",
  "isIfElseStatement",
  "isLabelStatement",
  "isLambdaExpressionStatement",
  "isLocalVariableDeclarationStatement",
  "isMonitorEnterStatement",
  "isMonitorExitStatement",
  "isReturnStatement",
  "isReturnExpressionStatement",
  "isStatements",
  "isSwitchStatement",
  "isSwitchStatementLabelBlock",
  "isSwitchStatementMultiLabelsBlock",
  "isThrowStatement",
  "isTryStatement",
  "isWhileStatement",
] as const;

test("BaseStatement defaults preserve Java values and shared sentinels", () => {
  const sentinel = NoStatement.NO_STATEMENT;
  const statement: BaseStatement = sentinel;

  for (const name of predicateNames) {
    assert.equal(statement[name](), false, name);
  }

  assert.equal(statement.getCondition(), NoExpression.NO_EXPRESSION);
  assert.equal(statement.getExpression(), NoExpression.NO_EXPRESSION);
  assert.equal(statement.getMonitor(), NoExpression.NO_EXPRESSION);
  assert.equal(statement.getElseStatements(), sentinel);
  assert.equal(statement.getFinallyStatements(), sentinel);
  assert.equal(statement.getStatements(), sentinel);
  assert.equal(statement.getTryStatements(), sentinel);
  assert.equal(statement.getInit(), NoExpression.NO_EXPRESSION);
  assert.equal(statement.getUpdate(), NoExpression.NO_EXPRESSION);
  assert.equal(statement.getCatchClauses(), DefaultList.emptyList());
  assert.equal(statement.getCatchClauses(), statement.getCatchClauses());
  assert.equal(statement.getLineNumber(), UNKNOWN_LINE_NUMBER);

  assert.equal(statement.isList(), false);
  assert.equal(statement.getFirst(), sentinel);
  assert.equal(statement.getLast(), sentinel);
  assert.equal(statement.size(), 1);
  assertJavaError(() => statement.getList(), "UnsupportedOperationException");

  const iterator = statement.iterator();
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), sentinel);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
  assert.deepEqual([...statement], [sentinel]);
});

test("NoStatement preserves singleton text and named visitor dispatch", () => {
  const sentinel = NoStatement.NO_STATEMENT;
  const visitor = new RecordingVisitor();

  assert.equal(sentinel.toString(), "NoStatement");
  sentinel.accept(visitor);
  assert.equal(visitor.value, sentinel);
});
