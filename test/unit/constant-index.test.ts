import assert from "node:assert/strict";
import test from "node:test";

import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantNameAndType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantNameAndType.ts";
import { ConstantString } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantString.ts";

class TestConstantClass extends ConstantClass {
  public getProtectedNameIndex(): number {
    return this.nameIndex;
  }
}

class TestConstantString extends ConstantString {
  public getProtectedStringIndex(): number {
    return this.stringIndex;
  }
}

class TestConstantNameAndType extends ConstantNameAndType {
  public getProtectedNameIndex(): number {
    return this.nameIndex;
  }

  public getProtectedDescriptorIndex(): number {
    return this.descriptorIndex;
  }
}

test("index constants expose their Java tags and raw stored indices", () => {
  const classConstant = new TestConstantClass(65_535);
  const stringConstant = new TestConstantString(-1);
  const nameAndType = new TestConstantNameAndType(0, 32_768);

  assert.deepEqual(
    [classConstant, stringConstant, nameAndType].map((constant) => ({
      isConstant: constant instanceof Constant,
      tag: constant.getTag(),
    })),
    [
      { isConstant: true, tag: Constant.CONSTANT_Class },
      { isConstant: true, tag: Constant.CONSTANT_String },
      { isConstant: true, tag: Constant.CONSTANT_NameAndType },
    ],
  );

  assert.equal(classConstant.getNameIndex(), 65_535);
  assert.equal(classConstant.getProtectedNameIndex(), 65_535);
  assert.equal(stringConstant.getStringIndex(), -1);
  assert.equal(stringConstant.getProtectedStringIndex(), -1);
  assert.equal(nameAndType.getNameIndex(), 0);
  assert.equal(nameAndType.getProtectedNameIndex(), 0);
  assert.equal(nameAndType.getDescriptorIndex(), 32_768);
  assert.equal(nameAndType.getProtectedDescriptorIndex(), 32_768);
});

test("index constant constructors preserve Java int-width semantics without validation", () => {
  assert.equal(new ConstantClass(0xffff_ffff).getNameIndex(), -1);
  assert.equal(new ConstantString(0x1_0000_0001).getStringIndex(), 1);

  const nameAndType = new ConstantNameAndType(0x8000_0000, -2);
  assert.equal(nameAndType.getNameIndex(), -2_147_483_648);
  assert.equal(nameAndType.getDescriptorIndex(), -2);
});
