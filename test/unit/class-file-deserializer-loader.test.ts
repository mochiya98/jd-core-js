import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

function captureError(operation: () => unknown): Error {
  try {
    operation();
    assert.fail("Expected operation to throw");
  } catch (error: unknown) {
    assert.ok(error instanceof Error);
    return error;
  }
}

class InspectableLoaderDeserializer extends ClassFileDeserializer {
  public parseCalls = 0;
  public observedByte: number | null = null;

  private readonly sourceBytes: Uint8Array;
  private readonly result: ClassFile;

  public constructor(sourceBytes: Uint8Array, result: ClassFile) {
    super();
    this.sourceBytes = sourceBytes;
    this.result = result;
  }

  protected override loadClassFileFromReader(
    reader: ClassFileReader,
  ): ClassFile {
    this.parseCalls++;
    this.sourceBytes[0] = 0x7f;
    this.observedByte = reader.readUnsignedByte();
    return this.result;
  }
}

test("loader gating short-circuits load and throws the exact missing-class failure", () => {
  const calls: string[] = [];
  const loader: Loader = {
    canLoad(internalName: string): boolean {
      calls.push(`canLoad:${internalName}`);
      return false;
    },
    load(internalName: string): Uint8Array | null {
      calls.push(`load:${internalName}`);
      assert.fail("load must not be called after canLoad returns false");
    },
  };

  const error = captureError(() =>
    new ClassFileDeserializer().loadClassFile(loader, "DoesNotExist"),
  );

  assert.equal(error.name, "IllegalArgumentException");
  assert.equal(error.message, "Class 'DoesNotExist' could not be loaded");
  assert.deepEqual(calls, ["canLoad:DoesNotExist"]);
});

test("null bytes stop after one load attempt and produce the same missing-class failure", () => {
  const calls: string[] = [];
  const loader: Loader = {
    canLoad(internalName: string): boolean {
      calls.push(`canLoad:${internalName}`);
      return true;
    },
    load(internalName: string): Uint8Array | null {
      calls.push(`load:${internalName}`);
      return null;
    },
  };

  const error = captureError(() =>
    new ClassFileDeserializer().loadClassFile(loader, "pkg/Missing"),
  );

  assert.equal(error.name, "IllegalArgumentException");
  assert.equal(error.message, "Class 'pkg/Missing' could not be loaded");
  assert.deepEqual(calls, ["canLoad:pkg/Missing", "load:pkg/Missing"]);
});

test("single-class loading preserves byte ownership and parsed ClassFile identity", () => {
  const calls: string[] = [];
  const bytes = Uint8Array.of(1);
  const expected = new ClassFile(61, 0, 0, "pkg/Main", null, null, null, null, null);
  const deserializer = new InspectableLoaderDeserializer(bytes, expected);
  const loader: Loader = {
    canLoad(internalName: string): boolean {
      calls.push(`canLoad:${internalName}`);
      return true;
    },
    load(internalName: string): Uint8Array | null {
      calls.push(`load:${internalName}`);
      return bytes;
    },
  };

  const actual = deserializer.loadClassFile(loader, "pkg/Main");

  assert.equal(actual, expected);
  assert.equal(deserializer.parseCalls, 1);
  assert.equal(deserializer.observedByte, 0x7f);
  assert.equal(bytes[0], 0x7f);
  assert.deepEqual(calls, ["canLoad:pkg/Main", "load:pkg/Main"]);
});
