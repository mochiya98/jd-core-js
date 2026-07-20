import assert from "node:assert/strict";
import test from "node:test";

import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { CodeException } from "../../src/org/jd/core/v1/model/classfile/attribute/CodeException.ts";

class NamedAttribute implements Attribute {
  public readonly name: string;

  public constructor(name: string) {
    this.name = name;
  }
}

class OtherAttribute implements Attribute {}

class InspectableCodeException extends CodeException {
  public getProtectedValues(): readonly [number, number, number, number, number] {
    return [this.index, this.startPc, this.endPc, this.handlerPc, this.catchType];
  }
}

class OtherCodeException extends CodeException {}

class InspectableAttributeCode extends AttributeCode {
  public getProtectedValues(): readonly [
    number,
    number,
    Uint8Array | null,
    (CodeException | null)[] | null,
    Map<string | null, Attribute | null> | null,
  ] {
    return [
      this.maxStack,
      this.maxLocals,
      this.code,
      this.exceptionTable,
      this.attributes,
    ];
  }
}

function acceptAttribute(attribute: Attribute): Attribute {
  return attribute;
}

test("CodeException preserves Java fields, exact-class equality, hash, and text", () => {
  const first = new InspectableCodeException(
    0x1_0000_0001,
    0x1_0000_0002,
    0xffff_ffff,
    0x8000_0000,
    0x7fff_ffff,
  );
  const sameRange = new InspectableCodeException(99, 2, -1, 123, 456);
  const differentStart = new InspectableCodeException(1, 3, -1, -2147483648, 2147483647);
  const base = new CodeException(99, 2, -1, 123, 456);
  const otherSubclass = new OtherCodeException(99, 2, -1, 123, 456);
  const overflow = new CodeException(0, 2147483647, 2147483647, 0, 0);

  assert.deepEqual(first.getProtectedValues(), [1, 2, -1, -2147483648, 2147483647]);
  assert.equal(first.getStartPc(), 2);
  assert.equal(first.getEndPc(), -1);
  assert.equal(first.getHandlerPc(), -2147483648);
  assert.equal(first.getCatchType(), 2147483647);
  assert.equal(first.equals(first), true);
  assert.equal(first.equals(sameRange), true);
  assert.equal(first.equals(differentStart), false);
  assert.equal(first.equals(base), false);
  assert.equal(first.equals(otherSubclass), false);
  assert.equal(first.equals(null), false);
  assert.equal(first.equals({}), false);
  assert.equal(first.hashCode(), 969815435);
  assert.equal(first.hashCode(), sameRange.hashCode());
  assert.equal(overflow.hashCode(), 969815342);
  assert.equal(
    first.toString(),
    "CodeException{index=1, startPc=2, endPc=-1, handlerPc=-2147483648, catchType=2147483647}",
  );
});

test("AttributeCode retains nullable caller-owned code, exceptions, and nested attributes", () => {
  const code = new Uint8Array([0x80, 0xff, 0x01]);
  const firstException = new CodeException(0, 1, 2, 3, 4);
  const replacementException = new CodeException(1, 5, 6, 7, 8);
  const exceptionTable: (CodeException | null)[] = [firstException, null];
  const known = new NamedAttribute("known");
  const replacement = new NamedAttribute("replacement");
  const attributes = new Map<string | null, Attribute | null>([
    ["Known", known],
    ["NullValue", null],
    [null, new NamedAttribute("null-key")],
  ]);
  const attribute = new InspectableAttributeCode(
    0x1_0000_0001,
    0xffff_ffff,
    code,
    exceptionTable,
    attributes,
  );

  assert.deepEqual(attribute.getProtectedValues(), [1, -1, code, exceptionTable, attributes]);
  assert.equal(attribute.getMaxStack(), 1);
  assert.equal(attribute.getMaxLocals(), -1);
  assert.strictEqual(attribute.getCode(), code);
  assert.strictEqual(attribute.getExceptionTable(), exceptionTable);
  assert.equal(attribute.getAttribute<OtherAttribute>("Known"), known);
  assert.equal(attribute.getAttribute("Missing"), null);
  assert.equal(attribute.getAttribute("NullValue"), null);
  assert.equal((attribute.getAttribute(null) as NamedAttribute | null)?.name, "null-key");
  assert.equal(acceptAttribute(attribute), attribute);

  code[0] = 0x7f;
  exceptionTable[1] = replacementException;
  attributes.set("Known", replacement);
  assert.equal(attribute.getCode()?.[0], 0x7f);
  assert.strictEqual(attribute.getExceptionTable()?.[1], replacementException);
  assert.strictEqual(attribute.getAttribute("Known"), replacement);

  const nullAttribute = new AttributeCode(0, 0, null, null, null);
  assert.equal(nullAttribute.getCode(), null);
  assert.equal(nullAttribute.getExceptionTable(), null);
  assert.equal(nullAttribute.getAttribute("Known"), null);
});
