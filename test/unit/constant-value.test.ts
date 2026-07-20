import assert from "node:assert/strict";
import test from "node:test";

import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantDouble } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantLong.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { ConstantValue } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantValue.ts";

function floatRawBits(value: number): number {
  const view = new DataView(new ArrayBuffer(4));
  view.setFloat32(0, value, false);
  return view.getInt32(0, false);
}

test("scalar constants expose their Java tags and stored payloads", () => {
  const utf8 = new ConstantUtf8("str \u0083 \u0909 \u1109");
  const integer = new ConstantInteger(-15);
  const float = new ConstantFloat(123.456);
  const long = new ConstantLong(1_234_567_890_123_456_789n);
  const double = new ConstantDouble(789.101112);

  assert.deepEqual(
    [utf8, integer, float, long, double].map((constant) => ({
      isConstant: constant instanceof Constant,
      isConstantValue: constant instanceof ConstantValue,
      tag: constant.getTag(),
    })),
    [
      { isConstant: true, isConstantValue: true, tag: Constant.CONSTANT_Utf8 },
      { isConstant: true, isConstantValue: true, tag: Constant.CONSTANT_Integer },
      { isConstant: true, isConstantValue: true, tag: Constant.CONSTANT_Float },
      { isConstant: true, isConstantValue: true, tag: Constant.CONSTANT_Long },
      { isConstant: true, isConstantValue: true, tag: Constant.CONSTANT_Double },
    ],
  );

  assert.equal(utf8.getValue(), "str \u0083 \u0909 \u1109");
  assert.equal(integer.getValue(), -15);
  assert.equal(floatRawBits(float.getValue()), floatRawBits(Math.fround(123.456)));
  assert.equal(long.getValue(), 1_234_567_890_123_456_789n);
  assert.equal(double.getValue(), 789.101112);
});

test("scalar constant constructors preserve Java primitive-width semantics", () => {
  assert.equal(new ConstantUtf8(null).getValue(), null);

  assert.equal(new ConstantInteger(0xffff_ffff).getValue(), -1);
  assert.equal(new ConstantInteger(0x8000_0000).getValue(), -2_147_483_648);

  const roundedFloat = new ConstantFloat(16_777_217).getValue();
  assert.equal(roundedFloat, 16_777_216);
  assert.equal(Object.is(new ConstantFloat(-0).getValue(), -0), true);
  assert.equal(Number.isNaN(new ConstantFloat(Number.NaN).getValue()), true);

  assert.equal(new ConstantLong(0xffff_ffff_ffff_ffffn).getValue(), -1n);
  assert.equal(
    new ConstantLong(0x8000_0000_0000_0000n).getValue(),
    -9_223_372_036_854_775_808n,
  );

  assert.equal(Object.is(new ConstantDouble(-0).getValue(), -0), true);
  assert.equal(Number.isNaN(new ConstantDouble(Number.NaN).getValue()), true);
});
