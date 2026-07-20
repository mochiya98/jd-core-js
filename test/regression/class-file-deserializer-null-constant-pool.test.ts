import assert from "node:assert/strict";
import test from "node:test";

import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

class InspectableClassFileReader extends ClassFileReader {
  public getOffset(): number {
    return this.offset;
  }
}

class InspectableClassFileDeserializer extends ClassFileDeserializer {
  public readClassFile(reader: ClassFileReader): void {
    this.loadClassFileFromReader(reader);
  }
}

function bytes(...values: number[]): Uint8Array {
  return new Uint8Array(values);
}

function unsignedShort(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function integer(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

test("ClassFileDeserializer preserves the Java null constant-pool failure", () => {
  const classBytes = bytes(
    ...integer(ClassFileReader.JAVA_MAGIC_NUMBER),
    ...unsignedShort(0),
    ...unsignedShort(52),
    ...unsignedShort(0),
    ...unsignedShort(0x0021),
    ...unsignedShort(0),
    ...unsignedShort(0),
    ...unsignedShort(0),
    ...unsignedShort(0),
    ...unsignedShort(0),
    ...unsignedShort(0),
  );

  const reader = new InspectableClassFileReader(classBytes);

  assert.throws(
    () => new InspectableClassFileDeserializer().readClassFile(reader),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.name, "NullPointerException");
      assert.equal(
        error.message,
        'Cannot load from object array because "this.constants" is null',
      );
      return true;
    },
  );
  assert.equal(reader.getOffset(), 16);
});
