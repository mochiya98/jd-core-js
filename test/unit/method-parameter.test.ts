import assert from "node:assert/strict";
import test from "node:test";

import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeMethodParameters } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeMethodParameters.ts";
import { MethodParameter } from "../../src/org/jd/core/v1/model/classfile/attribute/MethodParameter.ts";

class TestMethodParameter extends MethodParameter {
  public getProtectedName(): string | null {
    return this.name;
  }

  public getProtectedAccess(): number {
    return this.access;
  }
}

class TestAttributeMethodParameters extends AttributeMethodParameters {
  public getProtectedParameters(): (MethodParameter | null)[] | null {
    return this.parameters;
  }
}

function acceptAttribute(attribute: Attribute): Attribute {
  return attribute;
}

test("MethodParameter preserves nullable names, Java int access, and exact text", () => {
  const parameter = new TestMethodParameter("value", 0x1_0000_0001);
  const unnamed = new MethodParameter(null, -1);

  assert.equal(parameter.getName(), "value");
  assert.equal(parameter.getProtectedName(), "value");
  assert.equal(parameter.getAccess(), 1);
  assert.equal(parameter.getProtectedAccess(), 1);
  assert.equal(parameter.toString(), "Parameter{name=value, access=1}");

  assert.equal(unnamed.getName(), null);
  assert.equal(unnamed.getAccess(), -1);
  assert.equal(unnamed.toString(), "Parameter{name=null, access=-1}");
});

test("AttributeMethodParameters retains the nullable caller-owned array", () => {
  const first = new MethodParameter("first", 0);
  const second = new MethodParameter("second", 16);
  const parameters: (MethodParameter | null)[] = [first, null];
  const attribute = new TestAttributeMethodParameters(parameters);
  const empty = new AttributeMethodParameters(null);

  assert.equal(acceptAttribute(attribute), attribute);
  assert.equal(attribute.getParameters(), parameters);
  assert.equal(attribute.getProtectedParameters(), parameters);
  assert.deepEqual(attribute.getParameters(), [first, null]);

  parameters[1] = second;
  assert.equal(attribute.getParameters()?.[1], second);
  assert.equal(empty.getParameters(), null);
});
