import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import type { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ClassFileCmpExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileCmpExpression.ts";

class TrackingVisitor extends AbstractNopExpressionVisitor {
  public expression: BinaryOperatorExpression | null = null;

  public override visitBinaryOperatorExpression(
    expression: BinaryOperatorExpression,
  ): void {
    this.expression = expression;
  }
}

test("ClassFileCmpExpression preserves the Java constructor and inherited binary behavior", () => {
  const left = new IntegerConstantExpression(PrimitiveType.TYPE_LONG, 1);
  const right = new IntegerConstantExpression(PrimitiveType.TYPE_LONG, 2);
  const expression = new ClassFileCmpExpression(0x1_0000_0001, left, right);

  assert.equal(expression.getLineNumber(), 1);
  assert.equal(expression.getType(), PrimitiveType.TYPE_INT);
  assert.equal(expression.getLeftExpression(), left);
  assert.equal(expression.getOperator(), "cmp");
  assert.equal(expression.getRightExpression(), right);
  assert.equal(expression.getPriority(), 7);
  assert.equal(expression.isBinaryOperatorExpression(), true);
  assert.equal(expression.constructor, ClassFileCmpExpression);
  assert.equal(
    expression.toString(),
    "BinaryOperatorExpression{IntegerConstantExpression{type=PrimitiveType{primitive=long}, value=1} cmp IntegerConstantExpression{type=PrimitiveType{primitive=long}, value=2}}",
  );

  const visitor = new TrackingVisitor();
  expression.accept(visitor);
  assert.equal(visitor.expression, expression);

  const replacementLeft = new IntegerConstantExpression(
    PrimitiveType.TYPE_FLOAT,
    3,
  );
  const replacementRight = new IntegerConstantExpression(
    PrimitiveType.TYPE_DOUBLE,
    4,
  );
  expression.setType(PrimitiveType.TYPE_BOOLEAN);
  expression.setLeftExpression(replacementLeft);
  expression.setOperator("changed");
  expression.setRightExpression(replacementRight);
  expression.setPriority(0x1_0000_0008);

  assert.equal(expression.getType(), PrimitiveType.TYPE_BOOLEAN);
  assert.equal(expression.getLeftExpression(), replacementLeft);
  assert.equal(expression.getOperator(), "changed");
  assert.equal(expression.getRightExpression(), replacementRight);
  assert.equal(expression.getPriority(), 8);
  assert.equal(
    expression.toString(),
    "BinaryOperatorExpression{IntegerConstantExpression{type=PrimitiveType{primitive=float}, value=3} changed IntegerConstantExpression{type=PrimitiveType{primitive=double}, value=4}}",
  );

  const nullOperands = new ClassFileCmpExpression(
    -1,
    null as unknown as IntegerConstantExpression,
    null as unknown as IntegerConstantExpression,
  );
  assert.equal(nullOperands.getLeftExpression(), null);
  assert.equal(nullOperands.getRightExpression(), null);
  assert.throws(() => nullOperands.toString(), { name: "NullPointerException" });
});
