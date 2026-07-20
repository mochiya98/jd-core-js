import assert from "node:assert/strict";
import test from "node:test";

import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeInnerClasses } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeInnerClasses.ts";
import { InnerClass } from "../../src/org/jd/core/v1/model/classfile/attribute/InnerClass.ts";

class TestInnerClass extends InnerClass {
  public getProtectedValues(): readonly [string | null, string | null, string | null, number] {
    return [this.innerTypeName, this.outerTypeName, this.innerName, this.innerAccessFlags];
  }
}

class TestAttributeInnerClasses extends AttributeInnerClasses {
  public getProtectedClasses(): (InnerClass | null)[] | null {
    return this.classes;
  }
}

function acceptsAttribute(_attribute: Attribute): void {}

test("InnerClass preserves nullable names and Java int access flags", () => {
  const innerClass = new TestInnerClass(
    "org/jd/core/test/Outer$Inner",
    null,
    null,
    0x1_8000_0001,
  );
  const nullInnerType = new InnerClass(null, "org/jd/core/test/Outer", "Inner", 0xffff_ffff);

  assert.deepEqual(
    innerClass.getProtectedValues(),
    ["org/jd/core/test/Outer$Inner", null, null, -2147483647],
  );
  assert.equal(innerClass.getInnerTypeName(), "org/jd/core/test/Outer$Inner");
  assert.equal(innerClass.getOuterTypeName(), null);
  assert.equal(innerClass.getInnerName(), null);
  assert.equal(innerClass.getInnerAccessFlags(), -2147483647);
  assert.equal(nullInnerType.getInnerTypeName(), null);
  assert.equal(nullInnerType.getOuterTypeName(), "org/jd/core/test/Outer");
  assert.equal(nullInnerType.getInnerName(), "Inner");
  assert.equal(nullInnerType.getInnerAccessFlags(), -1);
});

test("AttributeInnerClasses retains the nullable caller-owned array", () => {
  const first = new InnerClass("Outer$First", "Outer", "First", 1);
  const second = new InnerClass("Outer$Second", "Outer", "Second", 2);
  const classes: (InnerClass | null)[] = [first, null];
  const attribute = new TestAttributeInnerClasses(classes);
  const nullAttribute = new AttributeInnerClasses(null);

  acceptsAttribute(attribute);
  assert.strictEqual(attribute.getProtectedClasses(), classes);
  assert.strictEqual(attribute.getInnerClasses(), classes);
  assert.strictEqual(attribute.getInnerClasses()?.[0], first);
  assert.equal(attribute.getInnerClasses()?.[1], null);
  assert.equal(nullAttribute.getInnerClasses(), null);

  classes[0] = second;
  assert.strictEqual(attribute.getInnerClasses()?.[0], second);
});
