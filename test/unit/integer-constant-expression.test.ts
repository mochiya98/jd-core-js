import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

class ExposedIntegerConstantExpression extends IntegerConstantExpression {
  public accepts(type: Type): boolean {
    return this.checkType(type);
  }
}

class TrackingVisitor extends AbstractNopExpressionVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitIntegerConstantExpression(
    expression: IntegerConstantExpression,
  ): void {
    this.calls.push(["integer", expression]);
  }
}

const candidates = [
  PrimitiveType.TYPE_BOOLEAN,
  PrimitiveType.TYPE_BYTE,
  PrimitiveType.TYPE_CHAR,
  PrimitiveType.TYPE_SHORT,
  PrimitiveType.TYPE_INT,
  PrimitiveType.TYPE_LONG,
] as const;

const boundaryCases: ReadonlyArray<
  readonly [value: number, flags: number, compatibility: string]
> = [
  [-2147483648, PrimitiveType.FLAG_INT, "000010"],
  [-32769, PrimitiveType.FLAG_INT, "000010"],
  [
    -32768,
    PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
    "000110",
  ],
  [-129, PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT, "000110"],
  [
    -128,
    PrimitiveType.FLAG_BYTE | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
    "010110",
  ],
  [
    -1,
    PrimitiveType.FLAG_BYTE | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
    "010110",
  ],
  [
    0,
    PrimitiveType.FLAG_BOOLEAN |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    "111110",
  ],
  [
    1,
    PrimitiveType.FLAG_BOOLEAN |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    "111110",
  ],
  [
    2,
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    "011110",
  ],
  [
    127,
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    "011110",
  ],
  [
    128,
    PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
    "001110",
  ],
  [
    32767,
    PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
    "001110",
  ],
  [32768, PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_INT, "001010"],
  [65535, PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_INT, "001010"],
  [65536, PrimitiveType.FLAG_INT, "000010"],
  [2147483647, PrimitiveType.FLAG_INT, "000010"],
];

test("IntegerConstantExpression preserves Java constructors, int storage, text, and dispatch", () => {
  const implicitLine = new IntegerConstantExpression(
    PrimitiveType.TYPE_INT,
    0x1_0000_0001,
  );
  const explicitLine = new IntegerConstantExpression(
    0x1_0000_0001,
    PrimitiveType.TYPE_SHORT,
    0xffff_ffff,
  );

  assert.equal(implicitLine.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(implicitLine.getType(), PrimitiveType.TYPE_INT);
  assert.equal(implicitLine.getIntegerValue(), 1);
  assert.equal(implicitLine.getPriority(), 0);
  assert.equal(implicitLine.isIntegerConstantExpression(), true);
  assert.equal(
    implicitLine.toString(),
    "IntegerConstantExpression{type=PrimitiveType{primitive=int}, value=1}",
  );

  assert.equal(explicitLine.getLineNumber(), 1);
  assert.equal(explicitLine.getType(), PrimitiveType.TYPE_SHORT);
  assert.equal(explicitLine.getIntegerValue(), -1);

  const visitor = new TrackingVisitor();
  explicitLine.accept(visitor);
  assert.deepEqual(visitor.calls, [["integer", explicitLine]]);
});

test("constructor and setType preserve Java assertion-disabled behavior", () => {
  const assertionProbe = new Proxy(PrimitiveType.TYPE_INT, {
    get(target, property, receiver) {
      if (property === "isPrimitiveType") {
        return () => {
          throw new Error("assertion condition evaluated");
        };
      }
      return Reflect.get(target, property, receiver);
    },
  }) as Type;

  const expression = new IntegerConstantExpression(assertionProbe, 7);
  assert.equal(expression.getType(), assertionProbe);

  expression.setType(ObjectType.TYPE_STRING);
  assert.equal(expression.getType(), ObjectType.TYPE_STRING);

  expression.setType(assertionProbe);
  assert.equal(expression.getType(), assertionProbe);

  expression.setType(null as unknown as Type);
  assert.equal(expression.getType(), null);

  const nullConstructed = new IntegerConstantExpression(
    null as unknown as Type,
    8,
  );
  assert.equal(nullConstructed.getType(), null);
});

test("checkType follows every PrimitiveTypeUtil integer boundary", () => {
  for (const [value, flags, compatibility] of boundaryCases) {
    const expression = new ExposedIntegerConstantExpression(
      PrimitiveType.TYPE_INT,
      value,
    );

    assert.equal(
      candidates.map((candidate) => Number(expression.accepts(candidate))).join(""),
      compatibility,
      `compatibility for ${value}`,
    );

    const compatibleFlags = candidates.reduce(
      (result, candidate, index) =>
        compatibility[index] === "1" ? result | candidate.getFlags() : result,
      0,
    );
    assert.equal(compatibleFlags, flags, `flags for ${value}`);
    assert.equal(expression.accepts(ObjectType.TYPE_STRING), false);
  }

  const expression = new ExposedIntegerConstantExpression(
    PrimitiveType.TYPE_INT,
    0,
  );
  assert.throws(
    () => expression.accepts(null as unknown as Type),
    { name: "NullPointerException" },
  );
});
