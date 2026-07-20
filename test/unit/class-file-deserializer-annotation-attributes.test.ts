import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import type { ElementValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValue.ts";
import { Annotations } from "../../src/org/jd/core/v1/model/classfile/attribute/Annotations.ts";
import { AttributeAnnotationDefault } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeAnnotationDefault.ts";
import { AttributeParameterAnnotations } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeParameterAnnotations.ts";
import { ElementValueAnnotationValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueAnnotationValue.ts";
import { ElementValueArrayValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueArrayValue.ts";
import { ElementValueClassInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueClassInfo.ts";
import { ElementValueEnumConstValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueEnumConstValue.ts";
import { ElementValuePrimitiveType } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValuePrimitiveType.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

class InspectableClassFileDeserializer extends ClassFileDeserializer {
  public readAttributes(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): Map<string | null, Attribute | null> | null {
    return this.loadAttributes(reader, constants);
  }
}

function u2(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function i4(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function entry(nameIndex: number, length: number, payload: number[]): number[] {
  return [...u2(nameIndex), ...i4(length), ...payload];
}

function attributeBytes(entries: number[][], trailing = 0x7f): Uint8Array {
  return Uint8Array.from([...u2(entries.length), ...entries.flat(), trailing]);
}

function element(tag: string, ...payload: number[]): number[] {
  return [tag.charCodeAt(0), ...payload];
}

function constants(): Array<Constant | null> {
  return [
    null,
    new ConstantUtf8("AnnotationDefault"),
    new ConstantUtf8("RuntimeVisibleAnnotations"),
    new ConstantUtf8("RuntimeInvisibleAnnotations"),
    new ConstantUtf8("RuntimeVisibleParameterAnnotations"),
    new ConstantUtf8("RuntimeInvisibleParameterAnnotations"),
    new ConstantInteger(37),
    new ConstantUtf8("Ljava/lang/Deprecated;"),
    new ConstantUtf8("value"),
    new ConstantUtf8("Lpkg/Level;"),
    new ConstantUtf8("HIGH"),
    new ConstantUtf8("Ljava/lang/String;"),
    new ConstantUtf8("Lpkg/Nested;"),
    new ConstantUtf8("nested"),
    new ConstantUtf8("text"),
    new ConstantUtf8("hello"),
  ];
}

function captureError(operation: () => unknown): Error {
  try {
    operation();
    assert.fail("Expected operation to throw");
  } catch (error: unknown) {
    assert.ok(error instanceof Error);
    return error;
  }
}

const primitiveTags = ["B", "D", "F", "I", "J", "S", "Z", "C", "s"];
const deserializer = new InspectableClassFileDeserializer();
const pool = new ConstantPool(constants());

test("loadAttributes parses every element-value tag recursively for AnnotationDefault", () => {
  const values = [
    ...primitiveTags.map((tag) =>
      element(tag, ...u2(tag === "s" ? 15 : 6)),
    ),
    element("e", ...u2(9), ...u2(10)),
    element("c", ...u2(11)),
    element(
      "@",
      ...u2(12),
      ...u2(1),
      ...u2(13),
      ...element("s", ...u2(15)),
    ),
    element("[", ...u2(1), ...element("c", ...u2(11))),
  ];
  const payload = element("[", ...u2(values.length), ...values.flat());
  const reader = new ClassFileReader(
    attributeBytes([entry(1, 0, payload)]),
  );

  const attribute = deserializer
    .readAttributes(reader, pool)
    ?.get("AnnotationDefault");
  assert.ok(attribute instanceof AttributeAnnotationDefault);
  const defaultValue = attribute.getDefaultValue();
  assert.ok(defaultValue instanceof ElementValueArrayValue);
  const parsedValues = defaultValue.getValues();
  assert.ok(parsedValues !== null);
  assert.equal(parsedValues.length, 13);

  for (let index = 0; index < primitiveTags.length; index++) {
    const parsedValue: ElementValue | null | undefined = parsedValues[index];
    assert.ok(parsedValue instanceof ElementValuePrimitiveType);
    assert.equal(parsedValue.getType(), primitiveTags[index]?.charCodeAt(0));
    assert.equal(
      parsedValue.getConstValue(),
      pool.getConstant(primitiveTags[index] === "s" ? 15 : 6),
    );
  }

  const enumValue = parsedValues[9];
  assert.ok(enumValue instanceof ElementValueEnumConstValue);
  assert.equal(enumValue.getDescriptor(), "Lpkg/Level;");
  assert.equal(enumValue.getConstName(), "HIGH");

  const classValue = parsedValues[10];
  assert.ok(classValue instanceof ElementValueClassInfo);
  assert.equal(classValue.getClassInfo(), "Ljava/lang/String;");

  const annotationValue = parsedValues[11];
  assert.ok(annotationValue instanceof ElementValueAnnotationValue);
  const annotation = annotationValue.getAnnotationValue();
  assert.equal(annotation?.getDescriptor(), "Lpkg/Nested;");
  const pair = annotation?.getElementValuePairs()?.[0];
  assert.equal(pair?.getElementName(), "nested");
  const nestedPrimitive = pair?.getElementValue();
  assert.ok(nestedPrimitive instanceof ElementValuePrimitiveType);
  assert.equal(nestedPrimitive.getConstValue(), pool.getConstant(15));

  const arrayValue = parsedValues[12];
  assert.ok(arrayValue instanceof ElementValueArrayValue);
  const nestedClass = arrayValue.getValues()?.[0];
  assert.ok(nestedClass instanceof ElementValueClassInfo);
  assert.equal(nestedClass.getClassInfo(), "Ljava/lang/String;");
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("runtime annotation attributes retain visible and invisible map keys", () => {
  const visiblePayload = [
    ...u2(1),
    ...u2(7),
    ...u2(1),
    ...u2(8),
    ...element("I", ...u2(6)),
  ];
  const invisiblePayload = [...u2(1), ...u2(12), ...u2(0)];
  const reader = new ClassFileReader(
    attributeBytes([
      entry(2, 0, visiblePayload),
      entry(3, 0, invisiblePayload),
    ]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const visible = attributes.get("RuntimeVisibleAnnotations");
  const invisible = attributes.get("RuntimeInvisibleAnnotations");
  assert.ok(visible instanceof Annotations);
  assert.ok(invisible instanceof Annotations);
  assert.equal(
    visible.getAnnotations()?.[0]?.getDescriptor(),
    "Ljava/lang/Deprecated;",
  );
  assert.equal(invisible.getAnnotations()?.[0]?.getDescriptor(), "Lpkg/Nested;");
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("zero runtime-annotation counts omit the attribute entry", () => {
  const reader = new ClassFileReader(
    attributeBytes([entry(2, 2, u2(0))]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  assert.equal(attributes.has("RuntimeVisibleAnnotations"), false);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("parameter annotations preserve null outer payloads and null parameter slots", () => {
  const payload = [
    3,
    ...u2(0),
    ...u2(1),
    ...u2(7),
    ...u2(0),
    ...u2(0),
  ];
  const zeroPayload = [0];
  const reader = new ClassFileReader(
    attributeBytes([
      entry(4, 0, payload),
      entry(5, 0, zeroPayload),
    ]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const visible = attributes.get("RuntimeVisibleParameterAnnotations");
  const invisible = attributes.get("RuntimeInvisibleParameterAnnotations");
  assert.ok(visible instanceof AttributeParameterAnnotations);
  assert.ok(invisible instanceof AttributeParameterAnnotations);
  const parameters = visible.getParameterAnnotations();
  assert.deepEqual(parameters?.map((value) => value === null), [true, false, true]);
  assert.equal(
    parameters?.[1]?.getAnnotations()?.[0]?.getDescriptor(),
    "Ljava/lang/Deprecated;",
  );
  assert.equal(invisible.getParameterAnnotations(), null);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("invalid element-value tags report the signed byte and fail before later payload bytes", () => {
  const payload = [0xff, 0x12, 0x34];
  const reader = new ClassFileReader(
    attributeBytes([entry(1, payload.length, payload)]),
  );

  const error = captureError(() => deserializer.readAttributes(reader, pool));
  assert.equal(error.name, "ClassFileFormatException");
  assert.equal(error.message, "Invalid element value type: -1");
  assert.equal(reader.readUnsignedShort(), 0x1234);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});
