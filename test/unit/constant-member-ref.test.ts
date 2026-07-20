import assert from "node:assert/strict";
import test from "node:test";

import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";

class TestConstantMemberRef extends ConstantMemberRef {
  public getProtectedClassIndex(): number {
    return this.classIndex;
  }

  public getProtectedNameAndTypeIndex(): number {
    return this.nameAndTypeIndex;
  }
}

test("ConstantMemberRef exposes the shared Java tag and raw indices", () => {
  const memberRef = new TestConstantMemberRef(65_535, 32_768);

  assert.equal(memberRef instanceof Constant, true);
  assert.equal(memberRef.getTag(), Constant.CONSTANT_MemberRef);
  assert.equal(memberRef.getClassIndex(), 65_535);
  assert.equal(memberRef.getProtectedClassIndex(), 65_535);
  assert.equal(memberRef.getNameAndTypeIndex(), 32_768);
  assert.equal(memberRef.getProtectedNameAndTypeIndex(), 32_768);
});

test("ConstantMemberRef preserves Java int-width semantics without validation", () => {
  const memberRef = new ConstantMemberRef(0xffff_ffff, 0x1_0000_0001);

  assert.equal(memberRef.getTag(), 19);
  assert.equal(memberRef.getClassIndex(), -1);
  assert.equal(memberRef.getNameAndTypeIndex(), 1);
});
