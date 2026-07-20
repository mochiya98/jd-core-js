import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeLocalVariableTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLocalVariableTable.ts";
import { AttributeLocalVariableTypeTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLocalVariableTypeTable.ts";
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

function constants(): Array<Constant | null> {
  return [
    null,
    new ConstantUtf8("LocalVariableTable"),
    new ConstantUtf8("LocalVariableTypeTable"),
    new ConstantUtf8("first"),
    new ConstantUtf8("I"),
    new ConstantUtf8("second"),
    new ConstantUtf8("Ljava/lang/String;"),
    new ConstantUtf8("TT;"),
    new ConstantUtf8("Ljava/util/List<TT;>;"),
  ];
}

const deserializer = new InspectableClassFileDeserializer();
const pool = new ConstantPool(constants());

test("loadAttributes parses local-variable rows in source order", () => {
  const localVariablesPayload = [
    ...u2(2),
    ...u2(0),
    ...u2(5),
    ...u2(3),
    ...u2(4),
    ...u2(0),
    ...u2(5),
    ...u2(0xffff),
    ...u2(5),
    ...u2(6),
    ...u2(0xffff),
  ];
  const localVariableTypesPayload = [
    ...u2(2),
    ...u2(1),
    ...u2(4),
    ...u2(3),
    ...u2(7),
    ...u2(1),
    ...u2(6),
    ...u2(2),
    ...u2(5),
    ...u2(8),
    ...u2(2),
  ];
  const reader = new ClassFileReader(
    attributeBytes([
      entry(1, localVariablesPayload.length, localVariablesPayload),
      entry(2, localVariableTypesPayload.length, localVariableTypesPayload),
    ]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);

  const localVariables = attributes.get("LocalVariableTable");
  assert.ok(localVariables instanceof AttributeLocalVariableTable);
  assert.deepEqual(
    localVariables.getLocalVariableTable()?.map((localVariable) => ({
      startPc: localVariable?.getStartPc(),
      length: localVariable?.getLength(),
      name: localVariable?.getName(),
      descriptor: localVariable?.getDescriptor(),
      index: localVariable?.getIndex(),
    })),
    [
      { startPc: 0, length: 5, name: "first", descriptor: "I", index: 0 },
      {
        startPc: 5,
        length: 0xffff,
        name: "second",
        descriptor: "Ljava/lang/String;",
        index: 0xffff,
      },
    ],
  );

  const localVariableTypes = attributes.get("LocalVariableTypeTable");
  assert.ok(localVariableTypes instanceof AttributeLocalVariableTypeTable);
  assert.deepEqual(
    localVariableTypes.getLocalVariableTypeTable()?.map((localVariable) => ({
      startPc: localVariable?.getStartPc(),
      length: localVariable?.getLength(),
      name: localVariable?.getName(),
      signature: localVariable?.getSignature(),
      index: localVariable?.getIndex(),
    })),
    [
      { startPc: 1, length: 4, name: "first", signature: "TT;", index: 1 },
      {
        startPc: 6,
        length: 2,
        name: "second",
        signature: "Ljava/util/List<TT;>;",
        index: 2,
      },
    ],
  );
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes omits an empty local-variable table but retains an empty type-table wrapper", () => {
  const reader = new ClassFileReader(
    attributeBytes([entry(1, 2, u2(0)), entry(2, 2, u2(0))]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  assert.equal(attributes.has("LocalVariableTable"), false);

  const localVariableTypes = attributes.get("LocalVariableTypeTable");
  assert.ok(localVariableTypes instanceof AttributeLocalVariableTypeTable);
  assert.equal(localVariableTypes.getLocalVariableTypeTable(), null);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});
