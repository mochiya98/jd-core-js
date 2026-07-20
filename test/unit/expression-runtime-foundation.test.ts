import assert from "node:assert/strict";
import test from "node:test";

import { AbstractLineNumberExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberExpression.ts";
import { AbstractLineNumberTypeExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberTypeExpression.ts";
import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class TestLineExpression extends AbstractLineNumberExpression {
  public constructor(lineNumber?: number) {
    if (lineNumber === undefined) {
      super();
    } else {
      super(lineNumber);
    }
  }

  public getType(): Type {
    return PrimitiveType.TYPE_INT;
  }

  public accept(_visitor: ExpressionVisitor): void {}
}

class TestLineTypeExpression extends AbstractLineNumberTypeExpression {
  public constructor(type: Type);
  public constructor(lineNumber: number, type: Type);
  public constructor(lineNumberOrType: number | Type, type?: Type) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, type!);
    } else {
      super(lineNumberOrType);
    }
  }

  public accept(_visitor: ExpressionVisitor): void {}
}

class RecordingVisitor extends AbstractNopExpressionVisitor {
  public value: unknown = null;

  public override visitNoExpression(expression: unknown): void {
    this.value = expression;
  }
}

const predicateNames = [
  "isArrayExpression",
  "isBinaryOperatorExpression",
  "isBooleanExpression",
  "isCastExpression",
  "isConstructorInvocationExpression",
  "isDoubleConstantExpression",
  "isFieldReferenceExpression",
  "isFloatConstantExpression",
  "isIntegerConstantExpression",
  "isLengthExpression",
  "isLocalVariableReferenceExpression",
  "isLongConstantExpression",
  "isMethodInvocationExpression",
  "isNewArray",
  "isNewExpression",
  "isNewInitializedArray",
  "isNullExpression",
  "isObjectTypeReferenceExpression",
  "isPostOperatorExpression",
  "isPreOperatorExpression",
  "isStringConstantExpression",
  "isSuperConstructorInvocationExpression",
  "isSuperExpression",
  "isTernaryOperatorExpression",
  "isThisExpression",
] as const;

const sentinelGetterNames = [
  "getDimensionExpressionList",
  "getParameters",
  "getCondition",
  "getExpression",
  "getTrueExpression",
  "getFalseExpression",
  "getIndex",
  "getLeftExpression",
  "getRightExpression",
] as const;

test("BaseExpression defaults preserve Java values and the shared sentinel", () => {
  const sentinel = NoExpression.NO_EXPRESSION;
  const expression: BaseExpression = sentinel;

  for (const name of predicateNames) {
    assert.equal(expression[name](), false, name);
  }

  for (const name of sentinelGetterNames) {
    assert.equal(expression[name](), sentinel, name);
  }

  assert.equal(expression.getDescriptor(), "");
  assert.equal(expression.getDoubleValue(), 0);
  assert.equal(expression.getFloatValue(), 0);
  assert.equal(expression.getIntegerValue(), 0);
  assert.equal(expression.getInternalTypeName(), "");
  assert.equal(expression.getLongValue(), 0n);
  assert.equal(expression.getName(), "");
  assert.equal(expression.getObjectType(), ObjectType.TYPE_UNDEFINED_OBJECT);
  assert.equal(expression.getOperator(), "");
  assert.equal(expression.getStringValue(), "");

  assert.equal(expression.isList(), false);
  assert.equal(expression.getFirst(), sentinel);
  assert.equal(expression.getLast(), sentinel);
  assert.equal(expression.size(), 1);
  assertJavaError(() => expression.getList(), "UnsupportedOperationException");

  const iterator = expression.iterator();
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), sentinel);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
  assert.deepEqual([...expression], [sentinel]);
});

test("line-number expression bases preserve Java int storage, priority, and mutable type identity", () => {
  const defaultLine = new TestLineExpression();
  const explicitLine = new TestLineExpression(0x1_0000_0001);
  const defaultType = new TestLineTypeExpression(PrimitiveType.TYPE_LONG);
  const explicitType = new TestLineTypeExpression(
    0xffff_ffff,
    PrimitiveType.TYPE_INT,
  );

  assert.equal(defaultLine.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(defaultLine.getPriority(), 0);
  assert.equal(explicitLine.getLineNumber(), 1);
  assert.equal(explicitLine.getPriority(), 0);

  assert.equal(defaultType.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(defaultType.getType(), PrimitiveType.TYPE_LONG);
  assert.equal(explicitType.getLineNumber(), -1);
  assert.equal(explicitType.getType(), PrimitiveType.TYPE_INT);

  explicitType.setType(ObjectType.TYPE_STRING);
  assert.equal(explicitType.getType(), ObjectType.TYPE_STRING);
  explicitType.setType(null as unknown as Type);
  assert.equal(explicitType.getType(), null);
});

test("NoExpression preserves singleton state, exact text, and named visitor dispatch", () => {
  const sentinel = NoExpression.NO_EXPRESSION;
  const visitor = new RecordingVisitor();

  assert.equal(sentinel.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(sentinel.getType(), PrimitiveType.TYPE_VOID);
  assert.equal(sentinel.getPriority(), 0);
  assert.equal(sentinel.toString(), "NoExpression");

  sentinel.accept(visitor);
  assert.equal(visitor.value, sentinel);
});
