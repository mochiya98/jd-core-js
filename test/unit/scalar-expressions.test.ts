import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { CommentExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CommentExpression.ts";
import { DoubleConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/DoubleConstantExpression.ts";
import { FloatConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FloatConstantExpression.ts";
import { LongConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LongConstantExpression.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

if (false) {
  // @ts-expect-error Java exposes only the line-number BooleanExpression constructor.
  new BooleanExpression(true);
}

class RecordingVisitor extends AbstractNopExpressionVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitBooleanExpression(expression: BooleanExpression): void {
    this.calls.push(["boolean", expression]);
  }

  public override visitCommentExpression(expression: CommentExpression): void {
    this.calls.push(["comment", expression]);
  }

  public override visitDoubleConstantExpression(
    expression: DoubleConstantExpression,
  ): void {
    this.calls.push(["double", expression]);
  }

  public override visitFloatConstantExpression(
    expression: FloatConstantExpression,
  ): void {
    this.calls.push(["float", expression]);
  }

  public override visitLongConstantExpression(
    expression: LongConstantExpression,
  ): void {
    this.calls.push(["long", expression]);
  }

  public override visitNullExpression(expression: NullExpression): void {
    this.calls.push(["null", expression]);
  }

  public override visitStringConstantExpression(
    expression: StringConstantExpression,
  ): void {
    this.calls.push(["string", expression]);
  }
}

test("boolean, string, null, and comment expressions preserve Java state and text", () => {
  const explicitBoolean = new BooleanExpression(0x1_0000_0001, false);
  const string = new StringConstantExpression(7, 'a"b');
  const nullExpression = new NullExpression(8, ObjectType.TYPE_STRING);
  const comment = new CommentExpression("/* x */");

  assert.equal(BooleanExpression.TRUE.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(BooleanExpression.FALSE.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(BooleanExpression.TRUE.getType(), PrimitiveType.TYPE_BOOLEAN);
  assert.equal(BooleanExpression.TRUE.isTrue(), true);
  assert.equal(BooleanExpression.TRUE.isFalse(), false);
  assert.equal(BooleanExpression.FALSE.isTrue(), false);
  assert.equal(BooleanExpression.FALSE.isFalse(), true);
  assert.equal(BooleanExpression.TRUE.isBooleanExpression(), true);
  assert.equal(BooleanExpression.TRUE.toString(), "BooleanExpression{true}");
  assert.equal(explicitBoolean.getLineNumber(), 1);
  assert.equal(explicitBoolean.toString(), "BooleanExpression{false}");

  assert.equal(StringConstantExpression.EMPTY_STRING.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(StringConstantExpression.EMPTY_STRING.getStringValue(), "");
  assert.equal(StringConstantExpression.EMPTY_STRING.getType(), ObjectType.TYPE_STRING);
  assert.equal(StringConstantExpression.EMPTY_STRING.isStringConstantExpression(), true);
  assert.equal(string.getLineNumber(), 7);
  assert.equal(string.getStringValue(), 'a"b');
  assert.equal(string.toString(), 'StringConstantExpression{"a"b"}');

  assert.equal(nullExpression.getLineNumber(), 8);
  assert.equal(nullExpression.getType(), ObjectType.TYPE_STRING);
  assert.equal(nullExpression.isNullExpression(), true);
  assert.equal(
    nullExpression.toString(),
    "NullExpression{type=ObjectType{java/lang/String}}",
  );
  nullExpression.setType(PrimitiveType.TYPE_INT);
  assert.equal(nullExpression.getType(), PrimitiveType.TYPE_INT);
  nullExpression.setType(null as unknown as Type);
  assert.equal(nullExpression.getType(), null);
  assert.equal(nullExpression.toString(), "NullExpression{type=null}");

  assert.equal(comment.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(comment.getType(), PrimitiveType.TYPE_VOID);
  assert.equal(comment.getText(), "/* x */");
  assert.equal(comment.getPriority(), 0);
  assert.equal(comment.toString(), "CommentExpression{/* x */}");

  const nullString = new StringConstantExpression(null as unknown as string);
  const nullComment = new CommentExpression(null as unknown as string);
  assert.equal(nullString.getStringValue(), null);
  assert.equal(nullString.toString(), 'StringConstantExpression{"null"}');
  assert.equal(nullComment.getText(), null);
  assert.equal(nullComment.toString(), "CommentExpression{null}");
});

test("numeric expressions preserve Java widths, types, predicates, and formatting", () => {
  const double = new DoubleConstantExpression(0x1_0000_0001, 0.1);
  const float = new FloatConstantExpression(0xffff_ffff, 0.1);
  const long = new LongConstantExpression(3, (1n << 64n) + 7n);

  assert.equal(double.getLineNumber(), 1);
  assert.equal(double.getType(), PrimitiveType.TYPE_DOUBLE);
  assert.equal(double.getDoubleValue(), 0.1);
  assert.equal(double.isDoubleConstantExpression(), true);
  assert.equal(double.toString(), "DoubleConstantExpression{0.1}");

  assert.equal(float.getLineNumber(), -1);
  assert.equal(float.getType(), PrimitiveType.TYPE_FLOAT);
  assert.equal(float.getFloatValue(), Math.fround(0.1));
  assert.equal(float.isFloatConstantExpression(), true);
  assert.equal(float.toString(), "FloatConstantExpression{0.1}");

  assert.equal(long.getLineNumber(), 3);
  assert.equal(long.getType(), PrimitiveType.TYPE_LONG);
  assert.equal(long.getLongValue(), 7n);
  assert.equal(long.isLongConstantExpression(), true);
  assert.equal(long.toString(), "LongConstantExpression{7}");

  const doubleCases: Array<readonly [number, string]> = [
    [1, "1.0"],
    [1e6, "1000000.0"],
    [1e7, "1.0E7"],
    [1e-3, "0.001"],
    [1e-4, "1.0E-4"],
    [3.303e23, "3.303E23"],
    [Number.MIN_VALUE, "4.9E-324"],
    [-0, "-0.0"],
    [Number.POSITIVE_INFINITY, "Infinity"],
    [Number.NEGATIVE_INFINITY, "-Infinity"],
  ];

  for (const [value, text] of doubleCases) {
    assert.equal(
      new DoubleConstantExpression(value).toString(),
      `DoubleConstantExpression{${text}}`,
    );
  }
  assert.equal(
    new DoubleConstantExpression(Number.NaN).toString(),
    "DoubleConstantExpression{NaN}",
  );

  const floatCases: Array<readonly [number, string]> = [
    [1, "1.0"],
    [1e6, "1000000.0"],
    [1e7, "1.0E7"],
    [1e-3, "0.001"],
    [1e-4, "1.0E-4"],
    [0.1, "0.1"],
    [3.303e23, "3.303E23"],
    [2 ** -149, "1.4E-45"],
    [-0, "-0.0"],
  ];

  for (const [value, text] of floatCases) {
    assert.equal(
      new FloatConstantExpression(value).toString(),
      `FloatConstantExpression{${text}}`,
    );
  }
});

test("selected scalar expressions dispatch to their exact named visitor methods", () => {
  const expressions = [
    BooleanExpression.TRUE,
    new CommentExpression("x"),
    new DoubleConstantExpression(1),
    new FloatConstantExpression(2),
    new LongConstantExpression(3n),
    new NullExpression(ObjectType.TYPE_OBJECT),
    new StringConstantExpression("s"),
  ] as const;
  const visitor = new RecordingVisitor();

  for (const expression of expressions) {
    expression.accept(visitor);
  }

  assert.deepEqual(visitor.calls, [
    ["boolean", expressions[0]],
    ["comment", expressions[1]],
    ["double", expressions[2]],
    ["float", expressions[3]],
    ["long", expressions[4]],
    ["null", expressions[5]],
    ["string", expressions[6]],
  ]);
});
