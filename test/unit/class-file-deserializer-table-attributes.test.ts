import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeExceptions } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeExceptions.ts";
import { AttributeLineNumberTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLineNumberTable.ts";
import { AttributeMethodParameters } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeMethodParameters.ts";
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
    new ConstantUtf8("Exceptions"),
    new ConstantUtf8("LineNumberTable"),
    new ConstantUtf8("MethodParameters"),
    new ConstantClass(7),
    new ConstantClass(8),
    new ConstantUtf8("value"),
    new ConstantUtf8("java/io/IOException"),
    new ConstantUtf8("java/lang/RuntimeException"),
    new ConstantUtf8(null),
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
const pool = new ConstantPool(constants());

test("loadAttributes parses exception, line-number, and method-parameter payloads in source order", () => {
  const exceptionsPayload = [...u2(2), ...u2(4), ...u2(5)];
  const lineNumbersPayload = [
    ...u2(2),
    ...u2(0),
    ...u2(10),
    ...u2(0xffff),
    ...u2(0xffff),
  ];
  const parametersPayload = [
    2,
    ...u2(6),
    ...u2(0x0010),
    ...u2(9),
    ...u2(0xffff),
  ];
  const reader = new ClassFileReader(
    attributeBytes([
      entry(1, exceptionsPayload.length, exceptionsPayload),
      entry(2, lineNumbersPayload.length, lineNumbersPayload),
      entry(3, parametersPayload.length, parametersPayload),
    ]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);

  const exceptions = attributes.get("Exceptions");
  assert.ok(exceptions instanceof AttributeExceptions);
  assert.deepEqual(exceptions.getExceptionTypeNames(), [
    "java/io/IOException",
    "java/lang/RuntimeException",
  ]);

  const lineNumbers = attributes.get("LineNumberTable");
  assert.ok(lineNumbers instanceof AttributeLineNumberTable);
  assert.deepEqual(
    lineNumbers.getLineNumberTable()?.map((lineNumber) => [
      lineNumber?.getStartPc(),
      lineNumber?.getLineNumber(),
    ]),
    [
      [0, 10],
      [0xffff, 0xffff],
    ],
  );

  const parameters = attributes.get("MethodParameters");
  assert.ok(parameters instanceof AttributeMethodParameters);
  assert.deepEqual(
    parameters.getParameters()?.map((parameter) => [
      parameter?.getName(),
      parameter?.getAccess(),
    ]),
    [
      ["value", 0x0010],
      [null, 0xffff],
    ],
  );
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes retains known wrappers with null payloads for zero counts", () => {
  const reader = new ClassFileReader(
    attributeBytes([
      entry(1, 2, u2(0)),
      entry(2, 2, u2(0)),
      entry(3, 1, [0]),
    ]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);

  const exceptions = attributes.get("Exceptions");
  assert.ok(exceptions instanceof AttributeExceptions);
  assert.equal(exceptions.getExceptionTypeNames(), null);

  const lineNumbers = attributes.get("LineNumberTable");
  assert.ok(lineNumbers instanceof AttributeLineNumberTable);
  assert.equal(lineNumbers.getLineNumberTable(), null);

  const parameters = attributes.get("MethodParameters");
  assert.ok(parameters instanceof AttributeMethodParameters);
  assert.equal(parameters.getParameters(), null);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadParameters treats the one-byte count as unsigned", () => {
  const parameterRows = Array.from({ length: 255 }, (_, index) => [
    ...u2(6),
    ...u2(index),
  ]).flat();
  const payload = [0xff, ...parameterRows];
  const reader = new ClassFileReader(
    attributeBytes([entry(3, payload.length, payload)]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  const parameters = attributes?.get("MethodParameters");
  assert.ok(parameters instanceof AttributeMethodParameters);
  assert.equal(parameters.getParameters()?.length, 255);
  assert.equal(parameters.getParameters()?.[254]?.getName(), "value");
  assert.equal(parameters.getParameters()?.[254]?.getAccess(), 254);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadParameters resolves a zero name index before consuming access flags", () => {
  const payload = [1, ...u2(0), ...u2(0x1234)];
  const reader = new ClassFileReader(
    attributeBytes([entry(3, payload.length, payload)]),
  );

  const error = captureError(() => deserializer.readAttributes(reader, pool));
  assert.equal(error.name, "NullPointerException");
  assert.equal(
    error.message,
    'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantUtf8.getValue()" because "<local2>" is null',
  );
  assert.equal(reader.readUnsignedShort(), 0x1234);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("known table attributes ignore their declared lengths", () => {
  const payload = [...u2(1), ...u2(4)];
  const reader = new ClassFileReader(
    attributeBytes([entry(1, 0, payload)]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  const exceptions = attributes?.get("Exceptions");
  assert.ok(exceptions instanceof AttributeExceptions);
  assert.deepEqual(exceptions.getExceptionTypeNames(), ["java/io/IOException"]);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});
