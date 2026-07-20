import assert from "node:assert/strict";
import test from "node:test";

import { Annotation } from "../../src/org/jd/core/v1/model/classfile/attribute/Annotation.ts";
import type { ElementValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValue.ts";
import { ElementValueAnnotationValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueAnnotationValue.ts";
import { ElementValueArrayValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueArrayValue.ts";
import { ElementValueClassInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueClassInfo.ts";
import { ElementValuePair } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValuePair.ts";
import type { ElementValueVisitor } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueVisitor.ts";

class TestElementValuePair extends ElementValuePair {
  public getProtectedElementName(): string | null {
    return this.elementName;
  }

  public getProtectedElementValue(): ElementValue | null {
    return this.elementValue;
  }

  public replace(elementName: string | null, elementValue: ElementValue | null): void {
    this.elementName = elementName;
    this.elementValue = elementValue;
  }
}

class TestAnnotation extends Annotation {
  public getProtectedDescriptor(): string | null {
    return this.descriptor;
  }

  public getProtectedElementValuePairs(): (ElementValuePair | null)[] | null {
    return this.elementValuePairs;
  }

  public replace(
    descriptor: string | null,
    elementValuePairs: (ElementValuePair | null)[] | null,
  ): void {
    this.descriptor = descriptor;
    this.elementValuePairs = elementValuePairs;
  }
}

class TestElementValueAnnotationValue extends ElementValueAnnotationValue {
  public getProtectedAnnotationValue(): Annotation | null {
    return this.annotationValue;
  }

  public replace(annotationValue: Annotation | null): void {
    this.annotationValue = annotationValue;
  }
}

class TestElementValueArrayValue extends ElementValueArrayValue {
  public getProtectedValues(): (ElementValue | null)[] | null {
    return this.values;
  }

  public replace(values: (ElementValue | null)[] | null): void {
    this.values = values;
  }
}

class RecordingVisitor implements ElementValueVisitor {
  public readonly events: Array<{ kind: string; value: ElementValue }> = [];

  public visitElementValuePrimitiveType(elementValue: ElementValue): void {
    this.events.push({ kind: "primitive", value: elementValue });
  }

  public visitElementValueClassInfo(elementValue: ElementValue): void {
    this.events.push({ kind: "class-info", value: elementValue });
  }

  public visitElementValueAnnotationValue(elementValue: ElementValue): void {
    this.events.push({ kind: "annotation", value: elementValue });
  }

  public visitElementValueEnumConstValue(elementValue: ElementValue): void {
    this.events.push({ kind: "enum", value: elementValue });
  }

  public visitElementValueArrayValue(elementValue: ElementValue): void {
    this.events.push({ kind: "array", value: elementValue });
  }
}

test("element-value pairs and annotations retain nullable recursive graph references", () => {
  const first = new ElementValueClassInfo("I");
  const second = new ElementValueClassInfo("J");
  const pair = new TestElementValuePair("value", first);
  const nullPair = new ElementValuePair(null, null);

  assert.equal(pair.getElementName(), "value");
  assert.equal(pair.getProtectedElementName(), "value");
  assert.strictEqual(pair.getElementValue(), first);
  assert.strictEqual(pair.getElementValue<ElementValueClassInfo>(), first);
  assert.strictEqual(pair.getProtectedElementValue(), first);
  assert.equal(nullPair.getElementName(), null);
  assert.equal(nullPair.getElementValue(), null);

  pair.replace("other", second);
  assert.equal(pair.getElementName(), "other");
  assert.strictEqual(pair.getElementValue(), second);

  const tail = new ElementValuePair("tail", first);
  const pairs: (ElementValuePair | null)[] = [pair, null, tail];
  const annotation = new TestAnnotation("Lexample/Graph;", pairs);
  const nullAnnotation = new Annotation(null, null);

  assert.equal(annotation.getDescriptor(), "Lexample/Graph;");
  assert.equal(annotation.getProtectedDescriptor(), "Lexample/Graph;");
  assert.strictEqual(annotation.getElementValuePairs(), pairs);
  assert.strictEqual(annotation.getProtectedElementValuePairs(), pairs);
  assert.deepEqual(annotation.getElementValuePairs(), [pair, null, tail]);
  assert.equal(nullAnnotation.getDescriptor(), null);
  assert.equal(nullAnnotation.getElementValuePairs(), null);

  const inserted = new ElementValuePair("inserted", second);
  pairs[1] = inserted;
  assert.strictEqual(annotation.getElementValuePairs()?.[1], inserted);

  const replacementPairs: (ElementValuePair | null)[] = [tail];
  annotation.replace("Lexample/Replacement;", replacementPairs);
  assert.equal(annotation.getDescriptor(), "Lexample/Replacement;");
  assert.strictEqual(annotation.getElementValuePairs(), replacementPairs);
});

test("annotation and array element values preserve payload identity and exact dispatch", () => {
  const first = new ElementValueClassInfo("I");
  const second = new ElementValueClassInfo("J");
  const nestedPairs: (ElementValuePair | null)[] = [
    new ElementValuePair("value", first),
  ];
  const nestedAnnotation = new Annotation("Lexample/Nested;", nestedPairs);
  const annotationValue = new TestElementValueAnnotationValue(nestedAnnotation);
  const nullAnnotationValue = new ElementValueAnnotationValue(null);

  assert.strictEqual(annotationValue.getAnnotationValue(), nestedAnnotation);
  assert.strictEqual(annotationValue.getProtectedAnnotationValue(), nestedAnnotation);
  assert.equal(nullAnnotationValue.getAnnotationValue(), null);
  assert.strictEqual(
    annotationValue.getAnnotationValue()?.getElementValuePairs()?.[0]?.getElementValue(),
    first,
  );

  const values: (ElementValue | null)[] = [first, null, annotationValue];
  const arrayValue = new TestElementValueArrayValue(values);
  const nullArrayValue = new ElementValueArrayValue(null);

  assert.strictEqual(arrayValue.getValues(), values);
  assert.strictEqual(arrayValue.getProtectedValues(), values);
  assert.deepEqual(arrayValue.getValues(), [first, null, annotationValue]);
  assert.equal(nullArrayValue.getValues(), null);

  values[1] = second;
  assert.strictEqual(arrayValue.getValues()?.[1], second);
  assert.strictEqual(arrayValue.getValues()?.[2], annotationValue);

  const replacementAnnotation = new Annotation("Lexample/Replacement;", null);
  annotationValue.replace(replacementAnnotation);
  assert.strictEqual(annotationValue.getAnnotationValue(), replacementAnnotation);

  const replacementValues: (ElementValue | null)[] = [annotationValue];
  arrayValue.replace(replacementValues);
  assert.strictEqual(arrayValue.getValues(), replacementValues);

  const visitor = new RecordingVisitor();
  annotationValue.accept(visitor);
  arrayValue.accept(visitor);

  assert.deepEqual(
    visitor.events.map(({ kind }) => kind),
    ["annotation", "array"],
  );
  assert.strictEqual(visitor.events[0]?.value, annotationValue);
  assert.strictEqual(visitor.events[1]?.value, arrayValue);
});
