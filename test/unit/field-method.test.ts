import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Field } from "../../src/org/jd/core/v1/model/classfile/Field.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";

class NamedAttribute implements Attribute {
  public readonly label: string;

  public constructor(label: string) {
    this.label = label;
  }
}

class OtherAttribute implements Attribute {}

class InspectableField extends Field {
  public hasSameAttributes(
    attributes: Map<string | null, Attribute | null> | null,
  ): boolean {
    return this.attributes === attributes;
  }
}

class InspectableMethod extends Method {
  public hasSameAttributes(
    attributes: Map<string | null, Attribute | null> | null,
  ): boolean {
    return this.attributes === attributes;
  }

  public hasSameConstants(constants: ConstantPool | null): boolean {
    return this.constants === constants;
  }
}

test("Field preserves constructor values, attribute ownership, and Java text", () => {
  const attribute = new NamedAttribute("field");
  const attributes = new Map<string | null, Attribute | null>([
    ["Known", attribute],
    ["NullValue", null],
    [null, new NamedAttribute("null-key")],
  ]);
  const field = new InspectableField(
    0xffff_ffff,
    "value",
    "Ljava/lang/String;",
    attributes,
  );

  assert.equal(field.getAccessFlags(), -1);
  assert.equal(field.getName(), "value");
  assert.equal(field.getDescriptor(), "Ljava/lang/String;");
  assert.equal(field.hasSameAttributes(attributes), true);
  assert.equal(field.getAttribute<OtherAttribute>("Known"), attribute);
  assert.equal(field.getAttribute("Missing"), null);
  assert.equal(field.getAttribute("NullValue"), null);
  assert.equal(field.getAttribute(null)?.constructor.name, "NamedAttribute");

  const replacement = new NamedAttribute("replacement");
  attributes.set("Known", replacement);
  assert.equal(field.getAttribute("Known"), replacement);
  assert.equal(field.toString(), "Field{value Ljava/lang/String;}");

  const nullField = new Field(0, null, null, null);
  assert.equal(nullField.getAttribute("Known"), null);
  assert.equal(nullField.toString(), "Field{null null}");
});

test("Method preserves constructor values, constants identity, and Java text", () => {
  const attribute = new NamedAttribute("method");
  const attributes = new Map<string | null, Attribute | null>([
    ["Code", attribute],
  ]);
  const constants = new ConstantPool([]);
  const method = new InspectableMethod(
    0x1_0000_0001,
    "run",
    "()V",
    attributes,
    constants,
  );

  assert.equal(method.getAccessFlags(), 1);
  assert.equal(method.getName(), "run");
  assert.equal(method.getDescriptor(), "()V");
  assert.equal(method.hasSameAttributes(attributes), true);
  assert.equal(method.getAttribute<OtherAttribute>("Code"), attribute);
  assert.equal(method.getAttribute("Missing"), null);
  assert.equal(method.getConstants(), constants);
  assert.equal(method.hasSameConstants(constants), true);
  assert.equal(method.toString(), "Method{run ()V}");

  const nullMethod = new Method(0, null, null, null, null);
  assert.equal(nullMethod.getAttribute("Code"), null);
  assert.equal(nullMethod.getConstants(), null);
  assert.equal(nullMethod.toString(), "Method{null null}");
});
