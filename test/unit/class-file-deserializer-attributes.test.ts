import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { AttributeConstantValue } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeConstantValue.ts";
import { AttributeDeprecated } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeDeprecated.ts";
import { AttributeSignature } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSignature.ts";
import { AttributeSourceFile } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSourceFile.ts";
import { AttributeSynthetic } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSynthetic.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { UnknownAttribute } from "../../src/org/jd/core/v1/model/classfile/attribute/UnknownAttribute.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantString } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantString.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

class FakeUtf8Constant extends Constant {
  public constructor() {
    super(Constant.CONSTANT_Utf8);
  }
}

class InspectableClassFileDeserializer extends ClassFileDeserializer {
  public readAttributes(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): Map<string | null, Attribute | null> | null {
    return this.loadAttributes(reader, constants);
  }
}

function u2(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function i4(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function entry(nameIndex: number, length: number, payload: number[] = []): number[] {
  return [...u2(nameIndex), ...i4(length), ...payload];
}

function attributeBytes(entries: number[][], trailing: number[] = []): Uint8Array {
  return Uint8Array.from([...u2(entries.length), ...entries.flat(), ...trailing]);
}

function constants(): Array<Constant | null> {
  return [
    null,
    new ConstantUtf8("ConstantValue"),
    new ConstantUtf8("Deprecated"),
    new ConstantUtf8("Signature"),
    new ConstantUtf8("SourceFile"),
    new ConstantUtf8("Synthetic"),
    new ConstantUtf8("FutureAttribute"),
    new ConstantString(10),
    new ConstantUtf8("Ljava/util/List<Ljava/lang/String;>;"),
    new ConstantUtf8("Example.java"),
    new ConstantUtf8("hello"),
    new ConstantUtf8("Deprecated"),
    new ConstantInteger(1),
    null,
    new ConstantUtf8(null),
    new FakeUtf8Constant(),
  ];
}

function captureError(operation: () => unknown): Error {
  try {
    operation();
    assert.fail("Expected operation to throw");
  } catch (error: unknown) {
    assert.ok(error instanceof Error);
    return error;
  }
}

const deserializer = new InspectableClassFileDeserializer();

test("loadAttributes returns null for zero attributes without consuming following data", () => {
  const reader = new ClassFileReader(Uint8Array.from([0, 0, 0x7f]));

  assert.equal(deserializer.readAttributes(reader, new ConstantPool(constants())), null);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes parses scalar, marker, and unknown attributes with replacement and skip semantics", () => {
  const poolValues = constants();
  const reader = new ClassFileReader(
    attributeBytes(
      [
        entry(1, 2, u2(7)),
        entry(2, 0),
        entry(3, 2, u2(8)),
        entry(4, 2, u2(9)),
        entry(5, 0),
        entry(6, 3, [0xaa, 0xbb, 0xcc]),
        entry(11, 0),
      ],
      [0x7f],
    ),
  );

  const attributes = deserializer.readAttributes(reader, new ConstantPool(poolValues));
  assert.ok(attributes !== null);
  assert.equal(attributes.size, 6);

  const constantValue = attributes.get("ConstantValue");
  assert.ok(constantValue instanceof AttributeConstantValue);
  assert.strictEqual(constantValue.getConstantValue(), poolValues[10]);

  assert.ok(attributes.get("Deprecated") instanceof AttributeDeprecated);

  const signature = attributes.get("Signature");
  assert.ok(signature instanceof AttributeSignature);
  assert.equal(signature.getSignature(), "Ljava/util/List<Ljava/lang/String;>;");

  const sourceFile = attributes.get("SourceFile");
  assert.ok(sourceFile instanceof AttributeSourceFile);
  assert.equal(sourceFile.getSourceFile(), "Example.java");

  assert.ok(attributes.get("Synthetic") instanceof AttributeSynthetic);
  assert.ok(attributes.get("FutureAttribute") instanceof UnknownAttribute);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes validates every selected fixed-length attribute before reading payload", () => {
  for (const [nameIndex, length] of [
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 1],
    [5, 1],
  ] as const) {
    const reader = new ClassFileReader(
      attributeBytes([entry(nameIndex, length)], [0x7f]),
    );
    const error = captureError(() =>
      deserializer.readAttributes(reader, new ConstantPool(constants())),
    );

    assert.equal(error.name, "ClassFileFormatException");
    assert.equal(error.message, "Invalid attribute length");
    assert.equal(reader.readUnsignedByte(), 0x7f);
  }
});

test("loadAttributes preserves malformed attribute-name failure types and cursor timing", () => {
  const cases = [
    {
      index: 12,
      name: "ClassFileFormatException",
      message: "Invalid attributes",
    },
    {
      index: 13,
      name: "NullPointerException",
      message:
        'Cannot invoke "org.jd.core.v1.model.classfile.constant.Constant.getTag()" because "<local8>" is null',
    },
    {
      index: 14,
      name: "NullPointerException",
      message: 'Cannot invoke "String.hashCode()" because "<local10>" is null',
    },
    {
      index: 15,
      name: "ClassCastException",
      message:
        "class org.jd.core.v1.model.classfile.constant.FakeUtf8Constant cannot be cast to class org.jd.core.v1.model.classfile.constant.ConstantUtf8 (org.jd.core.v1.model.classfile.constant.FakeUtf8Constant and org.jd.core.v1.model.classfile.constant.ConstantUtf8 are in unnamed module of loader 'app')",
    },
  ] as const;

  for (const expected of cases) {
    const reader = new ClassFileReader(
      attributeBytes([entry(expected.index, 0)], [0x7f]),
    );
    const error = captureError(() =>
      deserializer.readAttributes(reader, new ConstantPool(constants())),
    );

    assert.equal(error.name, expected.name);
    assert.equal(error.message, expected.message);
    assert.equal(reader.readUnsignedByte(), 0x7f);
  }
});

test("loadAttributes uses signed unknown lengths and defers skip bounds failures", () => {
  const negativeReader = new ClassFileReader(
    attributeBytes([entry(6, -1)], [0x7f]),
  );
  const negative = deserializer.readAttributes(
    negativeReader,
    new ConstantPool(constants()),
  );
  assert.ok(negative?.get("FutureAttribute") instanceof UnknownAttribute);
  assert.equal(negativeReader.readUnsignedByte(), 0xff);

  const overrunReader = new ClassFileReader(attributeBytes([entry(6, 3)]));
  const overrun = deserializer.readAttributes(
    overrunReader,
    new ConstantPool(constants()),
  );
  assert.ok(overrun?.get("FutureAttribute") instanceof UnknownAttribute);

  const error = captureError(() => overrunReader.readUnsignedByte());
  assert.equal(error.name, "ArrayIndexOutOfBoundsException");
  assert.equal(error.message, "Index 11 out of bounds for length 8");
});
