import assert from "node:assert/strict";
import test from "node:test";

import { AbstractLineNumberTypeExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberTypeExpression.ts";
import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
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

class ProbeExpression extends AbstractLineNumberTypeExpression {
  public readonly label: string;

  public constructor(label: string) {
    super(PrimitiveType.TYPE_INT);
    this.label = label;
  }

  public accept(_visitor: ExpressionVisitor): void {}

  public override toString(): string {
    return this.label;
  }
}

class RecordingVisitor extends AbstractNopExpressionVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitExpressions(expression: unknown): void {
    this.calls.push(["expressions", expression]);
  }
}

function labels(expressions: Expressions): string {
  return expressions
    .toArray()
    .map((expression) => (expression as ProbeExpression).label)
    .join(",");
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

test("Expressions preserves constructors and inherited DefaultList behavior", () => {
  const first = new ProbeExpression("first");
  const second = new ProbeExpression("second");
  const third = new ProbeExpression("third");
  const source = [first, second];

  const empty = new Expressions();
  const withCapacity = new Expressions(4);
  const fromCollection = new Expressions(source);
  const emptyCollection = new Expressions([]);
  const oneFromCollection = new Expressions([first]);
  const oneFromVarargs = new Expressions(first);
  const fromVarargs = new Expressions(first, second, third);
  source[0] = third;

  assert.equal(empty.size(), 0);
  assert.equal(withCapacity.size(), 0);
  assert.equal(fromCollection.get(0), first);
  assert.equal(emptyCollection.size(), 0);
  assert.equal(labels(oneFromCollection), "first");
  assert.equal(labels(oneFromVarargs), "first");
  assert.equal(labels(fromVarargs), "first,second,third");
  assertJavaError(() => new Expressions(-1), "IllegalArgumentException");
  assertJavaError(
    () => new Expressions(null as unknown as Iterable<ProbeExpression>),
    "NullPointerException",
  );

  assert.equal(fromCollection.isList(), true);
  assert.equal(fromCollection.getFirst(), first);
  assert.equal(fromCollection.getLast(), second);
  assert.equal(fromCollection.getList(), fromCollection);
  assert.equal(fromCollection.size(), 2);
  assert.equal(fromCollection.set(1, third), second);
  assert.equal(fromCollection.add(second), true);
  assert.equal(fromCollection.remove(0), first);
  assert.equal(labels(fromCollection), "third,second");
  assert.equal(fromCollection.toString(), "[third, second]");

  const iterator = fromVarargs.iterator();
  assert.equal(iterator.next(), first);
  assert.equal(iterator.next(), second);
  assert.equal(iterator.next(), third);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");

  const failFast = fromVarargs.iterator();
  failFast.next();
  fromVarargs.add(first);
  assertJavaError(() => failFast.next(), "ConcurrentModificationException");
});

test("Expressions preserves BaseExpression defaults and exact visitor dispatch", () => {
  const expressions = new Expressions(
    new ProbeExpression("first"),
    new ProbeExpression("second"),
  );
  const expression: BaseExpression = expressions;
  const sentinel = NoExpression.NO_EXPRESSION;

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

  const visitor = new RecordingVisitor();
  expressions.accept(visitor);
  assert.deepEqual(visitor.calls, [["expressions", expressions]]);
});

const _expressionTypeCheck: Type = new ProbeExpression("type").getType();
void _expressionTypeCheck;
