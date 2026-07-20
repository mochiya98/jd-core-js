import assert from "node:assert/strict";
import test from "node:test";

import { ClassFileFormatException } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileFormatException.ts";

test("ClassFileFormatException preserves Java-style constructors and identity", () => {
  const empty = new ClassFileFormatException();
  const explicitNull = new ClassFileFormatException(null);
  const message = new ClassFileFormatException("Invalid CLASS file");

  assert.ok(empty instanceof ClassFileFormatException);
  assert.ok(empty instanceof Error);
  assert.equal(empty.name, "ClassFileFormatException");
  assert.equal(empty.message, "");
  assert.equal(empty.cause, undefined);

  assert.equal(explicitNull.name, "ClassFileFormatException");
  assert.equal(explicitNull.message, "");
  assert.equal(explicitNull.cause, undefined);

  assert.equal(message.name, "ClassFileFormatException");
  assert.equal(message.message, "Invalid CLASS file");
  assert.equal(message.cause, undefined);
});

test("ClassFileFormatException is thrown synchronously without wrapping", () => {
  const expected = new ClassFileFormatException("Invalid constant pool entry");

  assert.throws(
    () => {
      throw expected;
    },
    (actual: unknown) => actual === expected,
  );
});
