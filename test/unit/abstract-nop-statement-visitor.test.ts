import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";

const methodNames = [
  "visitAssertStatement",
  "visitBreakStatement",
  "visitByteCodeStatement",
  "visitCommentStatement",
  "visitContinueStatement",
  "visitDoWhileStatement",
  "visitExpressionStatement",
  "visitForEachStatement",
  "visitForStatement",
  "visitIfStatement",
  "visitIfElseStatement",
  "visitLabelStatement",
  "visitLambdaExpressionStatement",
  "visitLocalVariableDeclarationStatement",
  "visitNoStatement",
  "visitReturnExpressionStatement",
  "visitReturnStatement",
  "visitStatements",
  "visitSwitchStatement",
  "visitSwitchStatementDefaultLabel",
  "visitSwitchStatementExpressionLabel",
  "visitSwitchStatementLabelBlock",
  "visitSwitchStatementMultiLabelsBlock",
  "visitSynchronizedStatement",
  "visitThrowStatement",
  "visitTryStatement",
  "visitTryStatementResource",
  "visitTryStatementCatchClause",
  "visitTypeDeclarationStatement",
  "visitWhileStatement",
] as const;

class NopStatementVisitor extends AbstractNopStatementVisitor {}

test("AbstractNopStatementVisitor exposes exactly 30 inert visitor methods", () => {
  const visitor = new NopStatementVisitor();
  const actualMethodNames = Object.getOwnPropertyNames(
    AbstractNopStatementVisitor.prototype,
  )
    .filter((name) => name !== "constructor")
    .sort();

  assert.deepEqual(actualMethodNames, [...methodNames].sort());
  assert.deepEqual(Object.keys(visitor), []);

  const methods = visitor as unknown as Record<
    string,
    (value: unknown) => unknown
  >;
  for (const methodName of methodNames) {
    assert.equal(methods[methodName]?.call(visitor, null), undefined);
  }
});
