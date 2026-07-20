import assert from "node:assert/strict";
import test from "node:test";

import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { PrimitiveTypeUtil } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/PrimitiveTypeUtil.ts";

function assertJavaError(
  action: () => unknown,
  name: string,
  message?: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    if (message !== undefined) assert.equal(error.message, message);
    return true;
  });
}

test("PrimitiveTypeUtil maps descriptors with Java traversal and failure behavior", () => {
  assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor("I"), PrimitiveType.TYPE_INT);
  assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor("V"), PrimitiveType.TYPE_VOID);
  assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor("E"), null);
  assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor("Lx;"), null);

  const intArray = PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor("[I");
  assert.ok(intArray instanceof ObjectType);
  assert.equal(intArray.getInternalName(), "I");
  assert.equal(intArray.getQualifiedName(), "int");
  assert.equal(intArray.getName(), "int");
  assert.equal(intArray.getDimension(), 1);
  assert.equal(intArray.getDescriptor(), "[I");

  const booleanArray = PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor("[[Z");
  assert.ok(booleanArray instanceof ObjectType);
  assert.equal(booleanArray.getInternalName(), "Z");
  assert.equal(booleanArray.getQualifiedName(), "boolean");
  assert.equal(booleanArray.getName(), "boolean");
  assert.equal(booleanArray.getDimension(), 2);
  assert.equal(booleanArray.getDescriptor(), "[[Z");

  assertJavaError(() => PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor(""), "StringIndexOutOfBoundsException", "Index 0 out of bounds for length 0");
  assertJavaError(() => PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor("["), "StringIndexOutOfBoundsException", "Index 1 out of bounds for length 1");
  assertJavaError(() => PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor("A"), "ArrayIndexOutOfBoundsException", "Index -1 out of bounds for length 25");
  assertJavaError(
    () => PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor("[Lx;"),
    "NullPointerException",
    'Cannot invoke "org.jd.core.v1.model.javasyntax.type.PrimitiveType.getName()" because the return value of "org.jd.core.v1.model.javasyntax.type.PrimitiveType.getPrimitiveType(char)" is null',
  );
  assertJavaError(
    () => PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor(null as unknown as string),
    "NullPointerException",
    'Cannot invoke "String.charAt(int)" because "<parameter1>" is null',
  );
});

test("PrimitiveTypeUtil classifies every signed Java int range", () => {
  const cases: ReadonlyArray<readonly [number, PrimitiveType]> = [
    [-2147483648, PrimitiveType.MAYBE_INT_TYPE],
    [-32769, PrimitiveType.MAYBE_INT_TYPE],
    [-32768, PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE],
    [-129, PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE],
    [-128, PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE],
    [-1, PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE],
    [0, PrimitiveType.MAYBE_BOOLEAN_TYPE],
    [1, PrimitiveType.MAYBE_BOOLEAN_TYPE],
    [2, PrimitiveType.MAYBE_BYTE_TYPE],
    [127, PrimitiveType.MAYBE_BYTE_TYPE],
    [128, PrimitiveType.MAYBE_SHORT_TYPE],
    [32767, PrimitiveType.MAYBE_SHORT_TYPE],
    [32768, PrimitiveType.MAYBE_CHAR_TYPE],
    [65535, PrimitiveType.MAYBE_CHAR_TYPE],
    [65536, PrimitiveType.MAYBE_INT_TYPE],
    [2147483647, PrimitiveType.MAYBE_INT_TYPE],
  ];
  for (const [value, expected] of cases) {
    assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromValue(value), expected);
  }
  assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromValue(2147483648), PrimitiveType.MAYBE_INT_TYPE);
  assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromValue(4294967296), PrimitiveType.MAYBE_BOOLEAN_TYPE);
});

test("PrimitiveTypeUtil maps exact flags, intersections, and new-array tags", () => {
  const flags: ReadonlyArray<readonly [number, PrimitiveType | null]> = [
    [0, null],
    [PrimitiveType.FLAG_BOOLEAN, PrimitiveType.TYPE_BOOLEAN],
    [PrimitiveType.FLAG_CHAR, PrimitiveType.TYPE_CHAR],
    [PrimitiveType.FLAG_FLOAT, PrimitiveType.TYPE_FLOAT],
    [PrimitiveType.FLAG_DOUBLE, PrimitiveType.TYPE_DOUBLE],
    [PrimitiveType.FLAG_BYTE, PrimitiveType.TYPE_BYTE],
    [PrimitiveType.FLAG_SHORT, PrimitiveType.TYPE_SHORT],
    [PrimitiveType.FLAG_INT, PrimitiveType.TYPE_INT],
    [PrimitiveType.FLAG_LONG, PrimitiveType.TYPE_LONG],
    [PrimitiveType.FLAG_VOID, PrimitiveType.TYPE_VOID],
    [PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_INT, PrimitiveType.MAYBE_CHAR_TYPE],
    [PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT, PrimitiveType.MAYBE_SHORT_TYPE],
    [PrimitiveType.FLAG_BYTE | PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT, PrimitiveType.MAYBE_BYTE_TYPE],
    [PrimitiveType.FLAG_BOOLEAN | PrimitiveType.FLAG_BYTE | PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT, PrimitiveType.MAYBE_BOOLEAN_TYPE],
    [PrimitiveType.FLAG_BYTE | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT, PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE],
    [PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT, PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE],
    [PrimitiveType.FLAG_BOOLEAN | PrimitiveType.FLAG_BYTE | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT, PrimitiveType.MAYBE_NEGATIVE_BOOLEAN_TYPE],
    [PrimitiveType.FLAG_BOOLEAN | PrimitiveType.FLAG_CHAR, null],
    [-1, null],
  ];
  for (const [value, expected] of flags) {
    assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromFlags(value), expected);
  }

  assert.equal(PrimitiveTypeUtil.getCommonPrimitiveType(PrimitiveType.TYPE_BYTE, PrimitiveType.MAYBE_BYTE_TYPE), PrimitiveType.TYPE_BYTE);
  assert.equal(PrimitiveTypeUtil.getCommonPrimitiveType(PrimitiveType.TYPE_BOOLEAN, PrimitiveType.TYPE_BYTE), null);
  assertJavaError(
    () => PrimitiveTypeUtil.getCommonPrimitiveType(null as unknown as PrimitiveType, PrimitiveType.TYPE_BYTE),
    "NullPointerException",
    'Cannot invoke "org.jd.core.v1.model.javasyntax.type.PrimitiveType.getFlags()" because "<parameter1>" is null',
  );
  assertJavaError(
    () => PrimitiveTypeUtil.getCommonPrimitiveType(PrimitiveType.TYPE_BYTE, null as unknown as PrimitiveType),
    "NullPointerException",
    'Cannot invoke "org.jd.core.v1.model.javasyntax.type.PrimitiveType.getFlags()" because "<parameter2>" is null',
  );

  const tags: ReadonlyArray<readonly [number, PrimitiveType | null]> = [
    [3, null],
    [4, PrimitiveType.TYPE_BOOLEAN],
    [5, PrimitiveType.TYPE_CHAR],
    [6, PrimitiveType.TYPE_FLOAT],
    [7, PrimitiveType.TYPE_DOUBLE],
    [8, PrimitiveType.TYPE_BYTE],
    [9, PrimitiveType.TYPE_SHORT],
    [10, PrimitiveType.TYPE_INT],
    [11, PrimitiveType.TYPE_LONG],
    [12, null],
  ];
  for (const [tag, expected] of tags) {
    assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromTag(tag), expected);
  }
  assert.equal(PrimitiveTypeUtil.getPrimitiveTypeFromTag(4294967300), PrimitiveType.TYPE_BOOLEAN);
});
