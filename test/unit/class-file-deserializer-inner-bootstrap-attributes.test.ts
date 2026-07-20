import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeBootstrapMethods } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeBootstrapMethods.ts";
import { AttributeInnerClasses } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeInnerClasses.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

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

function entry(nameIndex: number, length: number, payload: number[]): number[] {
  return [...u2(nameIndex), ...i4(length), ...payload];
}

function attributeBytes(entries: number[][], trailing = 0x7f): Uint8Array {
  return Uint8Array.from([...u2(entries.length), ...entries.flat(), trailing]);
}

function constants(): Array<Constant | null> {
  return [
    null,
    new ConstantUtf8("BootstrapMethods"),
    new ConstantUtf8("InnerClasses"),
    new ConstantClass(4),
    new ConstantUtf8("pkg/Outer$Inner"),
    new ConstantClass(6),
    new ConstantUtf8("pkg/Outer"),
    new ConstantUtf8("Inner"),
    new ConstantClass(9),
    new ConstantUtf8("pkg/Outer$1"),
  ];
}

const deserializer = new InspectableClassFileDeserializer();
const pool = new ConstantPool(constants());

test("loadAttributes parses bootstrap methods and shares the zero-argument array", () => {
  const payload = [
    ...u2(3),
    ...u2(0xffff),
    ...u2(0),
    ...u2(2),
    ...u2(2),
    ...u2(3),
    ...u2(0xffff),
    ...u2(4),
    ...u2(0),
  ];
  const reader = new ClassFileReader(
    attributeBytes([entry(1, 0, payload)]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const attribute = attributes.get("BootstrapMethods");
  assert.ok(attribute instanceof AttributeBootstrapMethods);

  const methods = attribute.getBootstrapMethods();
  assert.ok(methods !== null);
  assert.equal(methods.length, 3);
  assert.equal(methods[0]?.getBootstrapMethodRef(), 0xffff);
  assert.equal(methods[1]?.getBootstrapMethodRef(), 2);
  assert.deepEqual(methods[1]?.getBootstrapArguments(), [3, 0xffff]);
  assert.equal(methods[2]?.getBootstrapMethodRef(), 4);
  assert.strictEqual(
    methods[0]?.getBootstrapArguments(),
    methods[2]?.getBootstrapArguments(),
  );
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes parses ordered inner classes with nullable outer and simple names", () => {
  const payload = [
    ...u2(2),
    ...u2(3),
    ...u2(5),
    ...u2(7),
    ...u2(0xffff),
    ...u2(8),
    ...u2(0),
    ...u2(0),
    ...u2(0x8000),
  ];
  const reader = new ClassFileReader(
    attributeBytes([entry(2, 0, payload)]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const attribute = attributes.get("InnerClasses");
  assert.ok(attribute instanceof AttributeInnerClasses);

  const classes = attribute.getInnerClasses();
  assert.ok(classes !== null);
  assert.deepEqual(
    classes.map((innerClass) => ({
      innerTypeName: innerClass?.getInnerTypeName(),
      outerTypeName: innerClass?.getOuterTypeName(),
      innerName: innerClass?.getInnerName(),
      flags: innerClass?.getInnerAccessFlags(),
    })),
    [
      {
        innerTypeName: "pkg/Outer$Inner",
        outerTypeName: "pkg/Outer",
        innerName: "Inner",
        flags: 0xffff,
      },
      {
        innerTypeName: "pkg/Outer$1",
        outerTypeName: null,
        innerName: null,
        flags: 0x8000,
      },
    ],
  );
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes retains wrappers with null payloads for zero table counts", () => {
  const reader = new ClassFileReader(
    attributeBytes([entry(1, 2, u2(0)), entry(2, 2, u2(0))]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);

  const bootstrapMethods = attributes.get("BootstrapMethods");
  const innerClasses = attributes.get("InnerClasses");
  assert.ok(bootstrapMethods instanceof AttributeBootstrapMethods);
  assert.ok(innerClasses instanceof AttributeInnerClasses);
  assert.equal(bootstrapMethods.getBootstrapMethods(), null);
  assert.equal(innerClasses.getInnerClasses(), null);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});
