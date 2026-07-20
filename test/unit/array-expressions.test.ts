import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { AbstractLineNumberTypeExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberTypeExpression.ts";
import { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { NewArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewArray.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class OperandExpression extends AbstractLineNumberTypeExpression {
  private readonly text: string;

  public constructor(lineNumber: number, type: Type, text: string) {
    super(lineNumber, type);
    this.text = text;
  }

  public override accept(_visitor: ExpressionVisitor): void {}

  public override toString(): string {
    return this.text;
  }
}

class RecordingVisitor extends AbstractNopExpressionVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitArrayExpression(expression: ArrayExpression): void {
    this.calls.push(["array", expression]);
  }

  public override visitNewArray(expression: NewArray): void {
    this.calls.push(["newArray", expression]);
  }
}

test("ArrayExpression derives its item type once and preserves Java mutation behavior", () => {
  const twoDimensionalOwner = new ObjectType(
    "pkg/Owner",
    "pkg.Owner",
    "Owner",
    2,
  );
  const array = new OperandExpression(11, twoDimensionalOwner, "array");
  const index = new OperandExpression(13, PrimitiveType.TYPE_INT, "index");
  const replacementArray = new OperandExpression(
    17,
    ObjectType.TYPE_STRING,
    "replacement",
  );
  const replacementIndex = new OperandExpression(
    19,
    PrimitiveType.TYPE_LONG,
    "replacementIndex",
  );

  const expression = new ArrayExpression(array, index);
  const explicit = new ArrayExpression(0x1_0000_0001, array, index);
  const itemType = expression.getType();

  assert.equal(expression.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicit.getLineNumber(), 1);
  assert.equal(expression.getExpression(), array);
  assert.equal(expression.getIndex(), index);
  assert.ok(itemType instanceof ObjectType);
  assert.notEqual(itemType, twoDimensionalOwner);
  assert.equal(itemType.getInternalName(), "pkg/Owner");
  assert.equal(itemType.getDimension(), 1);
  assert.equal(expression.getPriority(), 1);
  assert.equal(expression.isArrayExpression(), true);
  assert.equal(expression.toString(), "ArrayExpression{array[index]}");

  expression.setExpression(replacementArray);
  expression.setIndex(replacementIndex);
  assert.equal(expression.getExpression(), replacementArray);
  assert.equal(expression.getIndex(), replacementIndex);
  assert.equal(expression.getType(), itemType);
  assert.equal(expression.toString(), "ArrayExpression{replacement[replacementIndex]}");

  const primitiveArray = new ArrayExpression(
    new OperandExpression(23, PrimitiveType.TYPE_INT, "primitive"),
    index,
  );
  assert.equal(primitiveArray.getType(), PrimitiveType.TYPE_INT);

  const genericArrayType = new GenericType("T", 1);
  const genericArray = new ArrayExpression(
    new OperandExpression(29, genericArrayType, "generic"),
    index,
  );
  assert.notEqual(genericArray.getType(), genericArrayType);
  assert.equal(genericArray.getType().getDimension(), 0);

  assertJavaError(
    () => new ArrayExpression(null as unknown as OperandExpression, index),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      new ArrayExpression(
        new OperandExpression(31, null as unknown as Type, "nullType"),
        index,
      ),
    "NullPointerException",
  );

  expression.setExpression(null as unknown as OperandExpression);
  expression.setIndex(null as unknown as OperandExpression);
  assert.equal(expression.getExpression(), null);
  assert.equal(expression.getIndex(), null);
  assert.equal(expression.toString(), "ArrayExpression{null[null]}");
});

test("NewArray preserves type and dimension-list identity, nullability, and exact text", () => {
  const type = new ObjectType("pkg/Owner", "pkg.Owner", "Owner", 2);
  const firstDimension = new OperandExpression(
    37,
    PrimitiveType.TYPE_INT,
    "firstDimension",
  );
  const secondDimension = new OperandExpression(
    41,
    PrimitiveType.TYPE_INT,
    "secondDimension",
  );
  const dimensions = new Expressions(firstDimension, secondDimension);
  const replacement = new Expressions(secondDimension);
  const expression = new NewArray(0xffff_ffff, type, dimensions);

  assert.equal(expression.getLineNumber(), -1);
  assert.equal(expression.getType(), type);
  assert.equal(expression.getDimensionExpressionList(), dimensions);
  assert.equal(expression.getPriority(), 0);
  assert.equal(expression.isNewArray(), true);
  assert.equal(expression.toString(), "NewArray{ObjectType{pkg/Owner, dimension=2}}");

  expression.setDimensionExpressionList(replacement);
  assert.equal(expression.getDimensionExpressionList(), replacement);
  expression.setDimensionExpressionList(null);
  assert.equal(expression.getDimensionExpressionList(), null);
  assert.equal(expression.toString(), "NewArray{ObjectType{pkg/Owner, dimension=2}}");

  expression.setType(null as unknown as Type);
  assert.equal(expression.getType(), null);
  assert.equal(expression.toString(), "NewArray{null}");
});

test("array access and allocation expressions dispatch to exact named visitor methods", () => {
  const operand = new OperandExpression(43, ObjectType.TYPE_STRING, "operand");
  const index = new OperandExpression(47, PrimitiveType.TYPE_INT, "index");
  const array = new ArrayExpression(operand, index);
  const newArray = new NewArray(53, ObjectType.TYPE_STRING, index);
  const visitor = new RecordingVisitor();

  array.accept(visitor);
  newArray.accept(visitor);

  assert.deepEqual(visitor.calls, [
    ["array", array],
    ["newArray", newArray],
  ]);
});
