import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

class InspectableClassFileDeserializer extends ClassFileDeserializer {
  public readInterfaces(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): (string | null)[] | null {
    return this.loadInterfaces(reader, constants);
  }
}

function u2(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function interfaceBytes(indices: number[], trailing = 0x7f): Uint8Array {
  return Uint8Array.from([...u2(indices.length), ...indices.flatMap(u2), trailing]);
}

function constants(): Array<Constant | null> {
  return [
    null,
    new ConstantClass(4),
    new ConstantClass(5),
    new ConstantClass(6),
    new ConstantUtf8("java/io/Serializable"),
    new ConstantUtf8("java/lang/Cloneable"),
    new ConstantUtf8(null),
    new ConstantUtf8("not-a-class"),
    new ConstantClass(9),
    new ConstantClass(4),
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

test("loadInterfaces returns null for zero and resolves ordered class names", () => {
  const zeroReader = new ClassFileReader(interfaceBytes([]));
  assert.equal(deserializer.readInterfaces(zeroReader, pool), null);
  assert.equal(zeroReader.readUnsignedByte(), 0x7f);

  const reader = new ClassFileReader(interfaceBytes([1, 2, 3]));
  assert.deepEqual(deserializer.readInterfaces(reader, pool), [
    "java/io/Serializable",
    "java/lang/Cloneable",
    null,
  ]);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadInterfaces preserves malformed constant and index failures after consuming the index", () => {
  const cases = [
    {
      index: 7,
      name: "ClassCastException",
      message:
        "class org.jd.core.v1.model.classfile.constant.ConstantUtf8 cannot be cast to class org.jd.core.v1.model.classfile.constant.ConstantClass (org.jd.core.v1.model.classfile.constant.ConstantUtf8 and org.jd.core.v1.model.classfile.constant.ConstantClass are in unnamed module of loader 'app')",
    },
    {
      index: 0,
      name: "NullPointerException",
      message:
        'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantClass.getNameIndex()" because "<local2>" is null',
    },
    {
      index: 8,
      name: "ClassCastException",
      message:
        "class org.jd.core.v1.model.classfile.constant.ConstantClass cannot be cast to class org.jd.core.v1.model.classfile.constant.ConstantUtf8 (org.jd.core.v1.model.classfile.constant.ConstantClass and org.jd.core.v1.model.classfile.constant.ConstantUtf8 are in unnamed module of loader 'app')",
    },
    {
      index: 10,
      name: "ArrayIndexOutOfBoundsException",
      message: "Index 10 out of bounds for length 10",
    },
  ];

  for (const expected of cases) {
    const reader = new ClassFileReader(interfaceBytes([expected.index]));
    const error = captureError(() => deserializer.readInterfaces(reader, pool));

    assert.equal(error.name, expected.name);
    assert.equal(error.message, expected.message);
    assert.equal(reader.readUnsignedByte(), 0x7f);
  }
});
