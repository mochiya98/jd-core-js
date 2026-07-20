import assert from "node:assert/strict";
import test from "node:test";

import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";

test("Constants exposes every Java access-flag value and alias", () => {
  assert.deepEqual(Constants, {
    ACC_PUBLIC: 0x0001,
    ACC_PRIVATE: 0x0002,
    ACC_PROTECTED: 0x0004,
    ACC_STATIC: 0x0008,
    ACC_FINAL: 0x0010,
    ACC_SYNCHRONIZED: 0x0020,
    ACC_SUPER: 0x0020,
    ACC_OPEN: 0x0020,
    ACC_TRANSITIVE: 0x0020,
    ACC_VOLATILE: 0x0040,
    ACC_BRIDGE: 0x0040,
    ACC_STATIC_PHASE: 0x0040,
    ACC_TRANSIENT: 0x0080,
    ACC_VARARGS: 0x0080,
    ACC_NATIVE: 0x0100,
    ACC_INTERFACE: 0x0200,
    ACC_ABSTRACT: 0x0400,
    ACC_STRICT: 0x0800,
    ACC_SYNTHETIC: 0x1000,
    ACC_ANNOTATION: 0x2000,
    ACC_ENUM: 0x4000,
    ACC_MODULE: 0x8000,
    ACC_MANDATED: 0x8000,
  });
});
