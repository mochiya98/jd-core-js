import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import type { Field } from "../../src/org/jd/core/v1/model/classfile/Field.ts";
import type { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeSynthetic } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSynthetic.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

class InspectableClassFileDeserializer extends ClassFileDeserializer {
  public readFields(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): Array<Field | null> | null {
    return this.loadFields(reader, constants);
  }

  public readMethods(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): Array<Method | null> | null {
    return this.loadMethods(reader, constants);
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

interface MemberBytes {
  accessFlags: number;
  nameIndex: number;
  descriptorIndex: number;
  attributes?: number[];
}

function memberBytes(member: MemberBytes): number[] {
  return [
    ...u2(member.accessFlags),
    ...u2(member.nameIndex),
    ...u2(member.descriptorIndex),
    ...(member.attributes ?? u2(0)),
  ];
}

function tableBytes(members: MemberBytes[], trailing = 0x7f): Uint8Array {
  return Uint8Array.from([
    ...u2(members.length),
    ...members.flatMap(memberBytes),
    trailing,
  ]);
}

function syntheticAttributeBytes(): number[] {
  return [...u2(1), ...u2(3), ...i4(0)];
}

function constants(): Array<Constant | null> {
  return [
    null,
    new ConstantUtf8("first"),
    new ConstantUtf8("I"),
    new ConstantUtf8("Synthetic"),
    new ConstantUtf8("second"),
    new ConstantUtf8("Ljava/lang/String;"),
    new ConstantUtf8("<init>"),
    new ConstantUtf8("()V"),
    new ConstantUtf8("work"),
    new ConstantUtf8("(I)I"),
    new ConstantUtf8(null),
    new ConstantClass(1),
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

function attributesOf(
  member: Field | Method,
): Map<string | null, Attribute | null> | null {
  return (
    member as unknown as {
      attributes: Map<string | null, Attribute | null> | null;
    }
  ).attributes;
}

const deserializer = new InspectableClassFileDeserializer();
const pool = new ConstantPool(constants());

test("member table loaders return null for zero counts", () => {
  const fieldReader = new ClassFileReader(tableBytes([]));
  assert.equal(deserializer.readFields(fieldReader, pool), null);
  assert.equal(fieldReader.readUnsignedByte(), 0x7f);

  const methodReader = new ClassFileReader(tableBytes([]));
  assert.equal(deserializer.readMethods(methodReader, pool), null);
  assert.equal(methodReader.readUnsignedByte(), 0x7f);
});

test("member table loaders preserve order, attributes, nullable names, and method constant-pool identity", () => {
  const fieldReader = new ClassFileReader(
    tableBytes([
      {
        accessFlags: 0x0001,
        nameIndex: 1,
        descriptorIndex: 2,
        attributes: syntheticAttributeBytes(),
      },
      { accessFlags: 0x8000, nameIndex: 4, descriptorIndex: 5 },
      { accessFlags: 0xffff, nameIndex: 10, descriptorIndex: 10 },
    ]),
  );
  const fields = deserializer.readFields(fieldReader, pool);

  assert.ok(fields !== null);
  assert.deepEqual(
    fields.map((field) => [
      field?.getAccessFlags(),
      field?.getName(),
      field?.getDescriptor(),
    ]),
    [
      [0x0001, "first", "I"],
      [0x8000, "second", "Ljava/lang/String;"],
      [0xffff, null, null],
    ],
  );
  const fieldSynthetic = fields[0]?.getAttribute<AttributeSynthetic>("Synthetic");
  assert.ok(fieldSynthetic instanceof AttributeSynthetic);
  assert.equal(fields[1]?.getAttribute("Synthetic"), null);
  assert.equal(fields[2]?.getAttribute("Synthetic"), null);
  const fieldAttributes = attributesOf(fields[0] as Field);
  assert.ok(fieldAttributes !== null);
  assert.equal(fieldAttributes.get("Synthetic"), fieldSynthetic);
  assert.equal(attributesOf(fields[1] as Field), null);
  assert.equal(attributesOf(fields[2] as Field), null);
  assert.equal(fieldReader.readUnsignedByte(), 0x7f);

  const methodReader = new ClassFileReader(
    tableBytes([
      { accessFlags: 0x0001, nameIndex: 6, descriptorIndex: 7 },
      {
        accessFlags: 0x0009,
        nameIndex: 8,
        descriptorIndex: 9,
        attributes: syntheticAttributeBytes(),
      },
    ]),
  );
  const methods = deserializer.readMethods(methodReader, pool);

  assert.ok(methods !== null);
  assert.deepEqual(
    methods.map((method) => [
      method?.getAccessFlags(),
      method?.getName(),
      method?.getDescriptor(),
    ]),
    [
      [0x0001, "<init>", "()V"],
      [0x0009, "work", "(I)I"],
    ],
  );
  assert.equal(methods[0]?.getConstants(), pool);
  assert.equal(methods[1]?.getConstants(), pool);
  const methodSynthetic = methods[1]?.getAttribute<AttributeSynthetic>("Synthetic");
  assert.ok(methodSynthetic instanceof AttributeSynthetic);
  assert.notEqual(methodSynthetic, fieldSynthetic);
  assert.equal(attributesOf(methods[0] as Method), null);
  const methodAttributes = attributesOf(methods[1] as Method);
  assert.ok(methodAttributes !== null);
  assert.equal(methodAttributes.get("Synthetic"), methodSynthetic);
  assert.notEqual(methodAttributes, fieldAttributes);
  assert.equal(methodReader.readUnsignedByte(), 0x7f);
});

test("member name and descriptor lookup occurs after the attribute table is consumed", () => {
  const expectedMessage =
    "class org.jd.core.v1.model.classfile.constant.ConstantClass cannot be cast to class org.jd.core.v1.model.classfile.constant.ConstantUtf8 (org.jd.core.v1.model.classfile.constant.ConstantClass and org.jd.core.v1.model.classfile.constant.ConstantUtf8 are in unnamed module of loader 'app')";

  const cases: Array<{
    kind: "field" | "method";
    nameIndex: number;
    descriptorIndex: number;
  }> = [
    { kind: "field", nameIndex: 11, descriptorIndex: 2 },
    { kind: "field", nameIndex: 1, descriptorIndex: 11 },
    { kind: "method", nameIndex: 11, descriptorIndex: 7 },
    { kind: "method", nameIndex: 6, descriptorIndex: 11 },
  ];

  for (const expected of cases) {
    const reader = new ClassFileReader(
      tableBytes([
        {
          accessFlags: 0,
          nameIndex: expected.nameIndex,
          descriptorIndex: expected.descriptorIndex,
        },
      ]),
    );
    const error = captureError(() =>
      expected.kind === "field"
        ? deserializer.readFields(reader, pool)
        : deserializer.readMethods(reader, pool),
    );

    assert.equal(error.name, "ClassCastException");
    assert.equal(error.message, expectedMessage);
    assert.equal(reader.readUnsignedByte(), 0x7f);
  }
});
