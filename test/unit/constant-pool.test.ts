import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantString } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantString.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";

const constantPackage = "org.jd.core.v1.model.classfile.constant";

function assertJavaError(
  action: () => unknown,
  name: string,
  message: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    assert.equal(error.message, message);
    return true;
  });
}

function classCastMessage(source: string, target: string): string {
  const sourceName = `${constantPackage}.${source}`;
  const targetName = `${constantPackage}.${target}`;
  return `class ${sourceName} cannot be cast to class ${targetName} (${sourceName} and ${targetName} are in unnamed module of loader 'app')`;
}

class InspectableConstantPool extends ConstantPool {
  public hasSameConstants(constants: Array<Constant | null>): boolean {
    return this.constants === constants;
  }
}

function createConstants(): Array<Constant | null> {
  return [
    null,
    new ConstantUtf8("pkg/Type"),
    new ConstantClass(1),
    new ConstantUtf8("text"),
    new ConstantString(3),
    new ConstantInteger(7),
    null,
    new ConstantUtf8(null),
    new ConstantClass(5),
    new ConstantString(5),
    new ConstantClass(6),
    new ConstantString(6),
    new ConstantClass(99),
    new ConstantString(99),
    new ConstantString(2),
  ];
}

test("ConstantPool retains the raw array and getConstant remains unchecked", () => {
  const constants = createConstants();
  const pool = new InspectableConstantPool(constants);
  const replacement = new ConstantInteger(11);

  assert.equal(pool.hasSameConstants(constants), true);
  assert.equal(pool.getConstant(0), null);
  assert.equal(pool.getConstant<ConstantClass>(5), constants[5]);

  constants[5] = replacement;
  assert.equal(pool.getConstant(5), replacement);
  assert.equal(pool.toString(), "ConstantPool");
});

test("ConstantPool resolves class, string, and UTF-8 indirection", () => {
  const constants = createConstants();
  const pool = new ConstantPool(constants);

  assert.equal(pool.getConstantTypeName(2), "pkg/Type");
  assert.equal(pool.getConstantString(4), "text");
  assert.equal(pool.getConstantUtf8(7), null);
});

test("ConstantPool getConstantValue preserves identity and string indirection", () => {
  const constants = createConstants();
  const pool = new ConstantPool(constants);

  assert.equal(pool.getConstantValue(5), constants[5]);
  assert.equal(pool.getConstantValue(4), constants[3]);
  assert.equal(pool.getConstantValue(0), null);
  assert.equal(pool.getConstantValue(11), null);
  assert.equal(pool.getConstantValue(9), constants[5]);
});

test("ConstantPool preserves Java array bounds failures", () => {
  const pool = new ConstantPool(createConstants());

  assertJavaError(
    () => pool.getConstant(-1),
    "ArrayIndexOutOfBoundsException",
    "Index -1 out of bounds for length 15",
  );
  assertJavaError(
    () => pool.getConstant(15),
    "ArrayIndexOutOfBoundsException",
    "Index 15 out of bounds for length 15",
  );
  assertJavaError(
    () => pool.getConstantTypeName(12),
    "ArrayIndexOutOfBoundsException",
    "Index 99 out of bounds for length 15",
  );
  assertJavaError(
    () => pool.getConstantValue(13),
    "ArrayIndexOutOfBoundsException",
    "Index 99 out of bounds for length 15",
  );
});

test("ConstantPool preserves Java cast and null-dereference failures", () => {
  const pool = new ConstantPool(createConstants());

  assertJavaError(
    () => pool.getConstantTypeName(5),
    "ClassCastException",
    classCastMessage("ConstantInteger", "ConstantClass"),
  );
  assertJavaError(
    () => pool.getConstantString(5),
    "ClassCastException",
    classCastMessage("ConstantInteger", "ConstantString"),
  );
  assertJavaError(
    () => pool.getConstantUtf8(5),
    "ClassCastException",
    classCastMessage("ConstantInteger", "ConstantUtf8"),
  );
  assertJavaError(
    () => pool.getConstantValue(2),
    "ClassCastException",
    classCastMessage("ConstantClass", "ConstantValue"),
  );
  assertJavaError(
    () => pool.getConstantValue(14),
    "ClassCastException",
    classCastMessage("ConstantClass", "ConstantValue"),
  );
  assertJavaError(
    () => pool.getConstantTypeName(6),
    "NullPointerException",
    'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantClass.getNameIndex()" because "<local2>" is null',
  );
  assertJavaError(
    () => pool.getConstantTypeName(10),
    "NullPointerException",
    'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantUtf8.getValue()" because "<local3>" is null',
  );
  assertJavaError(
    () => pool.getConstantUtf8(0),
    "NullPointerException",
    'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantUtf8.getValue()" because "<local2>" is null',
  );
});
