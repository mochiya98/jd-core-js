import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { AbstractLineNumberTypeExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberTypeExpression.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { InstanceOfExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/InstanceOfExpression.ts";
import { LengthExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LengthExpression.ts";
import { ParenthesesExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ParenthesesExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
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

  public override visitCastExpression(expression: CastExpression): void {
    this.calls.push(["cast", expression]);
  }

  public override visitInstanceOfExpression(expression: InstanceOfExpression): void {
    this.calls.push(["instanceof", expression]);
  }

  public override visitLengthExpression(expression: LengthExpression): void {
    this.calls.push(["length", expression]);
  }

  public override visitParenthesesExpression(
    expression: ParenthesesExpression,
  ): void {
    this.calls.push(["parentheses", expression]);
  }

  public override visitPostOperatorExpression(
    expression: PostOperatorExpression,
  ): void {
    this.calls.push(["post", expression]);
  }

  public override visitPreOperatorExpression(expression: PreOperatorExpression): void {
    this.calls.push(["pre", expression]);
  }
}

test("parentheses, length, and unary operators preserve Java line and delegation behavior", () => {
  const first = new OperandExpression(11, PrimitiveType.TYPE_INT, "first");
  const second = new OperandExpression(13, ObjectType.TYPE_STRING, "second");

  const parentheses = new ParenthesesExpression(first);
  assert.equal(parentheses.getLineNumber(), 11);
  assert.equal(parentheses.getExpression(), first);
  assert.equal(parentheses.getType(), PrimitiveType.TYPE_INT);
  parentheses.setExpression(second);
  assert.equal(parentheses.getLineNumber(), 11);
  assert.equal(parentheses.getExpression(), second);
  assert.equal(parentheses.getType(), ObjectType.TYPE_STRING);
  assertJavaError(
    () => new ParenthesesExpression(null as unknown as OperandExpression),
    "NullPointerException",
  );
  parentheses.setExpression(null as unknown as OperandExpression);
  assertJavaError(() => parentheses.getType(), "NullPointerException");

  const length = new LengthExpression(first);
  const explicitLength = new LengthExpression(0x1_0000_0001, second);
  assert.equal(length.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicitLength.getLineNumber(), 1);
  assert.equal(length.getExpression(), first);
  assert.equal(length.getType(), PrimitiveType.TYPE_INT);
  assert.equal(length.getPriority(), 0);
  assert.equal(length.isLengthExpression(), true);
  assert.equal(length.toString(), "LengthExpression{first}");
  length.setExpression(second);
  assert.equal(length.getExpression(), second);
  assert.equal(length.toString(), "LengthExpression{second}");
  length.setExpression(null as unknown as OperandExpression);
  assert.equal(length.toString(), "LengthExpression{null}");

  const pre = new PreOperatorExpression("!", first);
  const explicitPre = new PreOperatorExpression(0xffff_ffff, "-", second);
  assert.equal(pre.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicitPre.getLineNumber(), -1);
  assert.equal(pre.getOperator(), "!");
  assert.equal(pre.getExpression(), first);
  assert.equal(pre.getType(), PrimitiveType.TYPE_INT);
  assert.equal(pre.getPriority(), 2);
  assert.equal(pre.isPreOperatorExpression(), true);
  assert.equal(pre.toString(), "PreOperatorExpression{! first}");
  pre.setExpression(second);
  assert.equal(pre.getType(), ObjectType.TYPE_STRING);
  assert.equal(pre.toString(), "PreOperatorExpression{! second}");
  pre.setExpression(null as unknown as OperandExpression);
  assert.equal(pre.toString(), "PreOperatorExpression{! null}");
  assertJavaError(() => pre.getType(), "NullPointerException");

  const post = new PostOperatorExpression(first, "++");
  const explicitPost = new PostOperatorExpression(0x1_0000_0002, second, "--");
  assert.equal(post.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicitPost.getLineNumber(), 2);
  assert.equal(post.getOperator(), "++");
  assert.equal(post.getExpression(), first);
  assert.equal(post.getType(), PrimitiveType.TYPE_INT);
  assert.equal(post.getPriority(), 1);
  assert.equal(post.isPostOperatorExpression(), true);
  assert.equal(post.toString(), "PostOperatorExpression{first ++}");
  post.setExpression(second);
  assert.equal(post.getType(), ObjectType.TYPE_STRING);
  assert.equal(post.toString(), "PostOperatorExpression{second ++}");
  post.setExpression(null as unknown as OperandExpression);
  assert.equal(post.toString(), "PostOperatorExpression{null ++}");
  assertJavaError(() => post.getType(), "NullPointerException");
});

test("cast and instanceof expressions preserve constructors, identity, mutation, and fixed results", () => {
  const first = new OperandExpression(17, PrimitiveType.TYPE_INT, "first");
  const second = new OperandExpression(19, ObjectType.TYPE_STRING, "second");
  const owner = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");

  const cast = new CastExpression(PrimitiveType.TYPE_LONG, first);
  const explicitCast = new CastExpression(0x1_0000_0003, owner, second);
  const implicitCast = new CastExpression(5, PrimitiveType.TYPE_DOUBLE, first, false);
  assert.equal(cast.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicitCast.getLineNumber(), 3);
  assert.equal(cast.getType(), PrimitiveType.TYPE_LONG);
  assert.equal(cast.getExpression(), first);
  assert.equal(cast.isExplicit(), true);
  assert.equal(explicitCast.isExplicit(), true);
  assert.equal(implicitCast.isExplicit(), false);
  assert.equal(cast.getPriority(), 3);
  assert.equal(cast.isCastExpression(), true);
  assert.equal(cast.toString(), "CastExpression{cast (PrimitiveType{primitive=long}) first}");
  cast.setType(owner);
  cast.setExpression(second);
  cast.setExplicit(false);
  assert.equal(cast.getType(), owner);
  assert.equal(cast.getExpression(), second);
  assert.equal(cast.isExplicit(), false);
  assert.equal(cast.toString(), "CastExpression{cast (ObjectType{pkg/Owner}) second}");
  const nullCast = new CastExpression(
    null as unknown as Type,
    null as unknown as OperandExpression,
  );
  assert.equal(nullCast.toString(), "CastExpression{cast (null) null}");

  const instanceOf = new InstanceOfExpression(first, owner);
  const explicitInstanceOf = new InstanceOfExpression(0xffff_ffff, second, owner);
  assert.equal(instanceOf.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicitInstanceOf.getLineNumber(), -1);
  assert.equal(instanceOf.getExpression(), first);
  assert.equal(instanceOf.getInstanceOfType(), owner);
  assert.equal(instanceOf.getType(), PrimitiveType.TYPE_BOOLEAN);
  assert.equal(instanceOf.getPriority(), 8);
  instanceOf.setExpression(second);
  assert.equal(instanceOf.getExpression(), second);
  const nullInstanceOf = new InstanceOfExpression(
    null as unknown as OperandExpression,
    null as unknown as ObjectType,
  );
  assert.equal(nullInstanceOf.getExpression(), null);
  assert.equal(nullInstanceOf.getInstanceOfType(), null);
  assert.equal(nullInstanceOf.getType(), PrimitiveType.TYPE_BOOLEAN);
});

test("single-operand expression classes dispatch to exact visitor methods", () => {
  const operand = new OperandExpression(1, PrimitiveType.TYPE_INT, "operand");
  const owner = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const expressions = [
    new CastExpression(PrimitiveType.TYPE_INT, operand),
    new InstanceOfExpression(operand, owner),
    new LengthExpression(operand),
    new ParenthesesExpression(operand),
    new PostOperatorExpression(operand, "++"),
    new PreOperatorExpression("!", operand),
  ] as const;
  const visitor = new RecordingVisitor();

  for (const expression of expressions) {
    expression.accept(visitor);
  }

  assert.deepEqual(visitor.calls, [
    ["cast", expressions[0]],
    ["instanceof", expressions[1]],
    ["length", expressions[2]],
    ["parentheses", expressions[3]],
    ["post", expressions[4]],
    ["pre", expressions[5]],
  ]);
});
