import assert from "node:assert/strict";
import test from "node:test";

import type { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantDouble } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantLong.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";
import { ConstantMethodHandle } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMethodHandle.ts";
import { ConstantMethodType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMethodType.ts";
import { ConstantNameAndType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantNameAndType.ts";
import { ConstantString } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantString.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileFormatException } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileFormatException.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

class InspectableClassFileDeserializer extends ClassFileDeserializer {
  public readConstants(reader: ClassFileReader) {
    return this.loadConstants(reader);
  }
}

function unsignedShort(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function intBits(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function floatBits(value: number): number[] {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setFloat32(0, value, false);
  return [...bytes];
}

function longBits(value: bigint): number[] {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigInt64(0, value, false);
  return [...bytes];
}

function doubleBits(value: number): number[] {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setFloat64(0, value, false);
  return [...bytes];
}

function completeConstantPoolBytes(): Uint8Array {
  return Uint8Array.from([
    ...unsignedShort(20),
    1,
    ...unsignedShort(3),
    0x41,
    0xc0,
    0x80,
    3,
    ...intBits(-2),
    4,
    ...floatBits(-0),
    5,
    ...longBits(-1n),
    6,
    ...doubleBits(-0),
    7,
    ...unsignedShort(0x1234),
    8,
    ...unsignedShort(0x2345),
    9,
    ...unsignedShort(1),
    ...unsignedShort(2),
    10,
    ...unsignedShort(3),
    ...unsignedShort(4),
    11,
    ...unsignedShort(5),
    ...unsignedShort(6),
    12,
    ...unsignedShort(7),
    ...unsignedShort(8),
    15,
    0xff,
    ...unsignedShort(0x3456),
    16,
    ...unsignedShort(0x4567),
    17,
    ...unsignedShort(9),
    ...unsignedShort(10),
    18,
    ...unsignedShort(11),
    ...unsignedShort(12),
    19,
    ...unsignedShort(0x5678),
    20,
    ...unsignedShort(0x6789),
  ]);
}

test("loadConstants preserves null count and slot-zero behavior", () => {
  const deserializer = new InspectableClassFileDeserializer();

  const zeroReader = new ClassFileReader(Uint8Array.from([0, 0, 0x7f]));
  assert.equal(deserializer.readConstants(zeroReader), null);
  assert.equal(zeroReader.readUnsignedByte(), 0x7f);

  const slotZeroReader = new ClassFileReader(Uint8Array.from([0, 1, 0x7f]));
  assert.deepEqual(deserializer.readConstants(slotZeroReader), [null]);
  assert.equal(slotZeroReader.readUnsignedByte(), 0x7f);
});

test("loadConstants parses every accepted tag with Java slot advancement", () => {
  const constants = new InspectableClassFileDeserializer().readConstants(
    new ClassFileReader(completeConstantPoolBytes()),
  );

  assert.ok(constants !== null);
  assert.equal(constants.length, 20);
  assert.equal(constants[0], null);

  assert.ok(constants[1] instanceof ConstantUtf8);
  assert.equal(constants[1].getValue(), "A\0");

  assert.ok(constants[2] instanceof ConstantInteger);
  assert.equal(constants[2].getValue(), -2);

  assert.ok(constants[3] instanceof ConstantFloat);
  assert.ok(Object.is(constants[3].getValue(), -0));

  assert.ok(constants[4] instanceof ConstantLong);
  assert.equal(constants[4].getValue(), -1n);
  assert.equal(constants[5], null);

  assert.ok(constants[6] instanceof ConstantDouble);
  assert.ok(Object.is(constants[6].getValue(), -0));
  assert.equal(constants[7], null);

  assert.ok(constants[8] instanceof ConstantClass);
  assert.equal(constants[8].getNameIndex(), 0x1234);

  assert.ok(constants[9] instanceof ConstantString);
  assert.equal(constants[9].getStringIndex(), 0x2345);

  for (const [index, classIndex, nameAndTypeIndex] of [
    [10, 1, 2],
    [11, 3, 4],
    [12, 5, 6],
    [16, 9, 10],
    [17, 11, 12],
  ] as const) {
    const constant: Constant | null | undefined = constants[index];
    assert.ok(constant instanceof ConstantMemberRef);
    assert.equal(constant.getClassIndex(), classIndex);
    assert.equal(constant.getNameAndTypeIndex(), nameAndTypeIndex);
  }

  assert.ok(constants[13] instanceof ConstantNameAndType);
  assert.equal(constants[13].getNameIndex(), 7);
  assert.equal(constants[13].getDescriptorIndex(), 8);

  assert.ok(constants[14] instanceof ConstantMethodHandle);
  assert.equal(constants[14].getReferenceKind(), -1);
  assert.equal(constants[14].getReferenceIndex(), 0x3456);

  assert.ok(constants[15] instanceof ConstantMethodType);
  assert.equal(constants[15].getDescriptorIndex(), 0x4567);

  assert.ok(constants[18] instanceof ConstantClass);
  assert.equal(constants[18].getNameIndex(), 0x5678);
  assert.ok(constants[19] instanceof ConstantClass);
  assert.equal(constants[19].getNameIndex(), 0x6789);
});

test("loadConstants rejects an invalid tag immediately with the Java error", () => {
  const reader = new ClassFileReader(Uint8Array.from([0, 2, 2, 0x7f]));

  assert.throws(
    () => new InspectableClassFileDeserializer().readConstants(reader),
    (error: unknown) => {
      assert.ok(error instanceof ClassFileFormatException);
      assert.equal(error.name, "ClassFileFormatException");
      assert.equal(error.message, "Invalid constant pool entry");
      return true;
    },
  );
  assert.equal(reader.readUnsignedByte(), 0x7f);
});
