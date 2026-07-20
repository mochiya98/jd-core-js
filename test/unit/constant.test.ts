import assert from "node:assert/strict";
import test from "node:test";

import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";

class TestConstant extends Constant {
  public constructor(tag: number) {
    super(tag);
  }

  public getProtectedTag(): number {
    return this.tag;
  }
}

test("Constant exposes every Java constant-pool tag value", () => {
  assert.deepEqual(
    {
      unknown: Constant.CONSTANT_Unknown,
      utf8: Constant.CONSTANT_Utf8,
      integer: Constant.CONSTANT_Integer,
      float: Constant.CONSTANT_Float,
      long: Constant.CONSTANT_Long,
      double: Constant.CONSTANT_Double,
      class: Constant.CONSTANT_Class,
      string: Constant.CONSTANT_String,
      fieldRef: Constant.CONSTANT_FieldRef,
      methodRef: Constant.CONSTANT_MethodRef,
      interfaceMethodRef: Constant.CONSTANT_InterfaceMethodRef,
      nameAndType: Constant.CONSTANT_NameAndType,
      methodHandle: Constant.CONSTANT_MethodHandle,
      methodType: Constant.CONSTANT_MethodType,
      invokeDynamic: Constant.CONSTANT_InvokeDynamic,
      memberRef: Constant.CONSTANT_MemberRef,
    },
    {
      unknown: 0,
      utf8: 1,
      integer: 3,
      float: 4,
      long: 5,
      double: 6,
      class: 7,
      string: 8,
      fieldRef: 9,
      methodRef: 10,
      interfaceMethodRef: 11,
      nameAndType: 12,
      methodHandle: 15,
      methodType: 16,
      invokeDynamic: 18,
      memberRef: 19,
    },
  );
});

test("Constant stores and returns a signed Java byte tag", () => {
  const observations = [-129, -128, -1, 0, 1, 127, 128, 255, 256].map(
    (tag) => {
      const constant = new TestConstant(tag);
      return {
        tag,
        protectedTag: constant.getProtectedTag(),
        returnedTag: constant.getTag(),
      };
    },
  );

  assert.deepEqual(observations, [
    { tag: -129, protectedTag: 127, returnedTag: 127 },
    { tag: -128, protectedTag: -128, returnedTag: -128 },
    { tag: -1, protectedTag: -1, returnedTag: -1 },
    { tag: 0, protectedTag: 0, returnedTag: 0 },
    { tag: 1, protectedTag: 1, returnedTag: 1 },
    { tag: 127, protectedTag: 127, returnedTag: 127 },
    { tag: 128, protectedTag: -128, returnedTag: -128 },
    { tag: 255, protectedTag: -1, returnedTag: -1 },
    { tag: 256, protectedTag: 0, returnedTag: 0 },
  ]);
});
