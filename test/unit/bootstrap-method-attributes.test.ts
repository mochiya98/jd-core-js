import assert from "node:assert/strict";
import test from "node:test";

import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeBootstrapMethods } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeBootstrapMethods.ts";
import { BootstrapMethod } from "../../src/org/jd/core/v1/model/classfile/attribute/BootstrapMethod.ts";

class TestBootstrapMethod extends BootstrapMethod {
  public getProtectedValues(): readonly [number, number[] | null] {
    return [this.bootstrapMethodRef, this.bootstrapArguments];
  }
}

class TestAttributeBootstrapMethods extends AttributeBootstrapMethods {
  public getProtectedBootstrapMethods(): (BootstrapMethod | null)[] | null {
    return this.bootstrapMethods;
  }
}

function acceptAttribute(attribute: Attribute): Attribute {
  return attribute;
}

test("BootstrapMethod preserves Java int storage and caller-owned argument arrays", () => {
  const argumentsArray = [7, 3, 11];
  const method = new TestBootstrapMethod(0x1_0000_0001, argumentsArray);
  const nullArguments = new BootstrapMethod(-1, null);

  assert.deepEqual(method.getProtectedValues(), [1, argumentsArray]);
  assert.equal(method.getBootstrapMethodRef(), 1);
  assert.strictEqual(method.getBootstrapArguments(), argumentsArray);
  assert.deepEqual(method.getBootstrapArguments(), [7, 3, 11]);
  assert.equal(nullArguments.getBootstrapMethodRef(), -1);
  assert.equal(nullArguments.getBootstrapArguments(), null);

  argumentsArray[1] = 13;
  assert.equal(method.getBootstrapArguments()?.[1], 13);
});

test("bootstrap wrappers retain nullable arrays and shared empty argument identity", () => {
  const sharedEmptyArguments: number[] = [];
  const first = new BootstrapMethod(1, sharedEmptyArguments);
  const second = new BootstrapMethod(2, sharedEmptyArguments);
  const replacement = new BootstrapMethod(3, [5]);
  const methods: (BootstrapMethod | null)[] = [first, null, second];
  const attribute = new TestAttributeBootstrapMethods(methods);
  const nullAttribute = new AttributeBootstrapMethods(null);

  assert.equal(acceptAttribute(attribute), attribute);
  assert.strictEqual(first.getBootstrapArguments(), sharedEmptyArguments);
  assert.strictEqual(second.getBootstrapArguments(), sharedEmptyArguments);
  assert.strictEqual(first.getBootstrapArguments(), second.getBootstrapArguments());
  assert.strictEqual(attribute.getProtectedBootstrapMethods(), methods);
  assert.strictEqual(attribute.getBootstrapMethods(), methods);
  assert.deepEqual(attribute.getBootstrapMethods(), [first, null, second]);
  assert.equal(nullAttribute.getBootstrapMethods(), null);

  methods[1] = replacement;
  assert.strictEqual(attribute.getBootstrapMethods()?.[1], replacement);
});
