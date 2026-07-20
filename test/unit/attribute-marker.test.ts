import assert from "node:assert/strict";
import test from "node:test";

import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeDeprecated } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeDeprecated.ts";
import { AttributeSynthetic } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSynthetic.ts";
import { UnknownAttribute } from "../../src/org/jd/core/v1/model/classfile/attribute/UnknownAttribute.ts";

function acceptAttribute(attribute: Attribute): Attribute {
  return attribute;
}

test("marker attributes preserve their distinct empty runtime identities", () => {
  const deprecated = new AttributeDeprecated();
  const anotherDeprecated = new AttributeDeprecated();
  const synthetic = new AttributeSynthetic();
  const unknown = new UnknownAttribute();

  assert.equal(acceptAttribute(deprecated), deprecated);
  assert.equal(acceptAttribute(synthetic), synthetic);
  assert.equal(acceptAttribute(unknown), unknown);

  assert.equal(deprecated.constructor.name, "AttributeDeprecated");
  assert.equal(synthetic.constructor.name, "AttributeSynthetic");
  assert.equal(unknown.constructor.name, "UnknownAttribute");

  assert.notEqual(AttributeDeprecated, AttributeSynthetic);
  assert.notEqual(AttributeDeprecated, UnknownAttribute);
  assert.notEqual(AttributeSynthetic, UnknownAttribute);
  assert.notEqual(deprecated, anotherDeprecated);

  assert.deepEqual(Object.keys(deprecated), []);
  assert.deepEqual(Object.keys(synthetic), []);
  assert.deepEqual(Object.keys(unknown), []);
});
