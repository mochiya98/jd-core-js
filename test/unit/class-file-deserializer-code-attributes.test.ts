import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { AttributeLineNumberTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLineNumberTable.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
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

const deserializer = new InspectableClassFileDeserializer();
const pool = new ConstantPool([
  null,
  new ConstantUtf8("Code"),
  new ConstantUtf8("LineNumberTable"),
] satisfies Array<Constant | null>);

test("loadAttributes parses Code bytes, exception rows, and nested attributes", () => {
  const codePayload = [
    ...u2(0xffff),
    ...u2(0x8000),
    ...i4(3),
    0x00,
    0x80,
    0xff,
    ...u2(2),
    ...u2(1),
    ...u2(2),
    ...u2(3),
    ...u2(4),
    ...u2(5),
    ...u2(6),
    ...u2(7),
    ...u2(0),
    ...u2(1),
    ...entry(2, 0, [...u2(1), ...u2(0xffff), ...u2(0x8000)]),
  ];
  const bytes = attributeBytes([entry(1, 0, codePayload)]);
  const reader = new ClassFileReader(bytes);

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const attribute = attributes.get("Code");
  assert.ok(attribute instanceof AttributeCode);
  assert.equal(attribute.getMaxStack(), 0xffff);
  assert.equal(attribute.getMaxLocals(), 0x8000);
  assert.deepEqual(attribute.getCode(), Uint8Array.from([0x00, 0x80, 0xff]));
  bytes[16] = 0x7f;
  assert.deepEqual(attribute.getCode(), Uint8Array.from([0x00, 0x80, 0xff]));
  assert.deepEqual(
    attribute.getExceptionTable()?.map((exception) => exception?.toString()),
    [
      "CodeException{index=0, startPc=1, endPc=2, handlerPc=3, catchType=4}",
      "CodeException{index=1, startPc=5, endPc=6, handlerPc=7, catchType=0}",
    ],
  );

  const lineNumbers = attribute.getAttribute<AttributeLineNumberTable>(
    "LineNumberTable",
  );
  assert.ok(lineNumbers instanceof AttributeLineNumberTable);
  assert.deepEqual(
    lineNumbers.getLineNumberTable()?.map((lineNumber) => ({
      startPc: lineNumber?.getStartPc(),
      lineNumber: lineNumber?.getLineNumber(),
    })),
    [{ startPc: 0xffff, lineNumber: 0x8000 }],
  );
  assert.equal(reader.readUnsignedByte(), 0x7f);
});


test("loadAttributes retains null Code components for zero counts", () => {
  const payload = [
    ...u2(1),
    ...u2(2),
    ...i4(0),
    ...u2(0),
    ...u2(0),
  ];
  const reader = new ClassFileReader(
    attributeBytes([entry(1, 0x7fffffff, payload)]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const attribute = attributes.get("Code");
  assert.ok(attribute instanceof AttributeCode);
  assert.equal(attribute.getMaxStack(), 1);
  assert.equal(attribute.getMaxLocals(), 2);
  assert.equal(attribute.getCode(), null);
  assert.equal(attribute.getExceptionTable(), null);
  assert.equal(attribute.getAttribute("LineNumberTable"), null);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes rejects a negative signed Code length before copying bytes", () => {
  const payload = [...u2(1), ...u2(2), ...i4(-1)];
  const reader = new ClassFileReader(
    attributeBytes([entry(1, 0, payload)]),
  );

  assert.throws(
    () => deserializer.readAttributes(reader, pool),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.name, "NegativeArraySizeException");
      assert.equal(error.message, "-1");
      return true;
    },
  );
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes leaves the Code cursor at the copy start when bytes are truncated", () => {
  const bytes = Uint8Array.from([
    ...u2(1),
    ...u2(1),
    ...i4(0),
    ...u2(1),
    ...u2(2),
    ...i4(3),
    0xaa,
    0xbb,
  ]);
  const reader = new ClassFileReader(bytes);

  assert.throws(
    () => deserializer.readAttributes(reader, pool),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.name, "ArrayIndexOutOfBoundsException");
      assert.equal(
        error.message,
        "arraycopy: last source index 19 out of bounds for byte[18]",
      );
      return true;
    },
  );
  assert.equal(reader.readUnsignedByte(), 0xaa);
});
