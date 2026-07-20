import assert from "node:assert/strict";
import test from "node:test";

import { Annotation } from "../../src/org/jd/core/v1/model/classfile/attribute/Annotation.ts";
import { Annotations } from "../../src/org/jd/core/v1/model/classfile/attribute/Annotations.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeAnnotationDefault } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeAnnotationDefault.ts";
import { AttributeParameterAnnotations } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeParameterAnnotations.ts";
import { ElementValueClassInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueClassInfo.ts";
import type { ElementValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValue.ts";

class TestAnnotations extends Annotations {
  public getProtectedAnnotations(): (Annotation | null)[] | null {
    return this.annotations;
  }
}

class TestAttributeParameterAnnotations extends AttributeParameterAnnotations {
  public getProtectedParameterAnnotations(): (Annotations | null)[] | null {
    return this.parameterAnnotations;
  }
}

class TestAttributeAnnotationDefault extends AttributeAnnotationDefault {
  public getProtectedDefaultValue(): ElementValue | null {
    return this.defaultValue;
  }
}

function acceptsAttribute(_attribute: Attribute): void {}

test("annotation-bearing attributes preserve nullable caller-owned references and map-key visibility", () => {
  const first = new Annotation("Lexample/First;", null);
  const second = new Annotation("Lexample/Second;", null);
  const annotationArray: (Annotation | null)[] = [first, null];
  const visible = new TestAnnotations(annotationArray);
  const invisible = new Annotations(null);
  const visibleMapValue = new Annotations(annotationArray);
  const parameterArray: (Annotations | null)[] = [visible, null, invisible];
  const parameters = new TestAttributeParameterAnnotations(parameterArray);
  const defaultValue = new ElementValueClassInfo("Ljava/lang/String;");
  const annotationDefault = new TestAttributeAnnotationDefault(defaultValue);
  const nullDefault = new AttributeAnnotationDefault(null);
  const attributes = new Map<string, Attribute>([
    ["RuntimeVisibleAnnotations", visibleMapValue],
    ["RuntimeInvisibleAnnotations", invisible],
  ]);

  acceptsAttribute(visible);
  acceptsAttribute(parameters);
  acceptsAttribute(annotationDefault);

  assert.strictEqual(visible.getProtectedAnnotations(), annotationArray);
  assert.strictEqual(visible.getAnnotations(), annotationArray);
  assert.equal(invisible.getAnnotations(), null);
  assert.strictEqual(parameters.getProtectedParameterAnnotations(), parameterArray);
  assert.strictEqual(parameters.getParameterAnnotations(), parameterArray);
  assert.strictEqual(parameters.getParameterAnnotations()?.[0], visible);
  assert.equal(parameters.getParameterAnnotations()?.[1], null);
  assert.strictEqual(parameters.getParameterAnnotations()?.[2], invisible);
  assert.strictEqual(annotationDefault.getProtectedDefaultValue(), defaultValue);
  assert.strictEqual(annotationDefault.getDefaultValue(), defaultValue);
  assert.equal(nullDefault.getDefaultValue(), null);

  assert.strictEqual(attributes.get("RuntimeVisibleAnnotations"), visibleMapValue);
  assert.strictEqual(attributes.get("RuntimeInvisibleAnnotations"), invisible);
  assert.strictEqual(visibleMapValue.constructor, invisible.constructor);

  annotationArray[0] = second;
  parameterArray.reverse();
  assert.strictEqual(visible.getAnnotations()?.[0], second);
  assert.deepEqual(parameters.getParameterAnnotations(), [invisible, null, visible]);
});
