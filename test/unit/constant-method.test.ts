import assert from "node:assert/strict";
import test from "node:test";

import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantMethodHandle } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMethodHandle.ts";
import { ConstantMethodType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMethodType.ts";

class TestConstantMethodHandle extends ConstantMethodHandle {
  public getProtectedReferenceKind(): number {
    return this.referenceKind;
  }

  public getProtectedReferenceIndex(): number {
    return this.referenceIndex;
  }

  public replaceProtectedValues(referenceKind: number, referenceIndex: number): void {
    this.referenceKind = referenceKind;
    this.referenceIndex = referenceIndex;
  }
}

class TestConstantMethodType extends ConstantMethodType {
  public getProtectedDescriptorIndex(): number {
    return this.descriptorIndex;
  }

  public replaceProtectedDescriptorIndex(descriptorIndex: number): void {
    this.descriptorIndex = descriptorIndex;
  }
}

test("method constants expose their Java tags and raw stored values", () => {
  const methodHandle = new TestConstantMethodHandle(-128, 65_535);
  const methodType = new TestConstantMethodType(32_768);

  assert.equal(methodHandle instanceof Constant, true);
  assert.equal(methodHandle.getTag(), Constant.CONSTANT_MethodHandle);
  assert.equal(methodHandle.getReferenceKind(), -128);
  assert.equal(methodHandle.getProtectedReferenceKind(), -128);
  assert.equal(methodHandle.getReferenceIndex(), 65_535);
  assert.equal(methodHandle.getProtectedReferenceIndex(), 65_535);

  assert.equal(methodType instanceof Constant, true);
  assert.equal(methodType.getTag(), Constant.CONSTANT_MethodType);
  assert.equal(methodType.getDescriptorIndex(), 32_768);
  assert.equal(methodType.getProtectedDescriptorIndex(), 32_768);
});

test("method constant constructors preserve Java int-width semantics without validation", () => {
  const methodHandle = new TestConstantMethodHandle(0xffff_ffff, 0x1_0000_0001);
  const methodType = new TestConstantMethodType(0x8000_0000);

  assert.equal(methodHandle.getReferenceKind(), -1);
  assert.equal(methodHandle.getReferenceIndex(), 1);
  assert.equal(methodType.getDescriptorIndex(), -2_147_483_648);

  methodHandle.replaceProtectedValues(7, 11);
  methodType.replaceProtectedDescriptorIndex(13);

  assert.equal(methodHandle.getReferenceKind(), 7);
  assert.equal(methodHandle.getReferenceIndex(), 11);
  assert.equal(methodType.getDescriptorIndex(), 13);
});
