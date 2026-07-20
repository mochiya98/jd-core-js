import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";

const methodNames = [
  "visitArrayExpression",
  "visitBinaryOperatorExpression",
  "visitBooleanExpression",
  "visitCastExpression",
  "visitCommentExpression",
  "visitConstructorInvocationExpression",
  "visitConstructorReferenceExpression",
  "visitDoubleConstantExpression",
  "visitEnumConstantReferenceExpression",
  "visitExpressions",
  "visitFieldReferenceExpression",
  "visitFloatConstantExpression",
  "visitIntegerConstantExpression",
  "visitInstanceOfExpression",
  "visitLambdaFormalParametersExpression",
  "visitLambdaIdentifiersExpression",
  "visitLengthExpression",
  "visitLocalVariableReferenceExpression",
  "visitLongConstantExpression",
  "visitMethodInvocationExpression",
  "visitMethodReferenceExpression",
  "visitNewArray",
  "visitNewExpression",
  "visitNewInitializedArray",
  "visitNoExpression",
  "visitNullExpression",
  "visitObjectTypeReferenceExpression",
  "visitParenthesesExpression",
  "visitPostOperatorExpression",
  "visitPreOperatorExpression",
  "visitStringConstantExpression",
  "visitSuperConstructorInvocationExpression",
  "visitSuperExpression",
  "visitTernaryOperatorExpression",
  "visitThisExpression",
  "visitTypeReferenceDotClassExpression",
] as const;

class NopExpressionVisitor extends AbstractNopExpressionVisitor {}

test("AbstractNopExpressionVisitor exposes exactly 36 inert visitor methods", () => {
  const visitor = new NopExpressionVisitor();
  const actualMethodNames = Object.getOwnPropertyNames(
    AbstractNopExpressionVisitor.prototype,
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
