import assert from "node:assert/strict";
import test from "node:test";

import { Annotation } from "../../src/org/jd/core/v1/model/classfile/attribute/Annotation.ts";
import { Annotations } from "../../src/org/jd/core/v1/model/classfile/attribute/Annotations.ts";
import { ElementValueAnnotationValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueAnnotationValue.ts";
import { ElementValueArrayValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueArrayValue.ts";
import { ElementValueClassInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueClassInfo.ts";
import { ElementValueEnumConstValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueEnumConstValue.ts";
import { ElementValuePair as ClassFileElementValuePair } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValuePair.ts";
import { ElementValuePrimitiveType } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValuePrimitiveType.ts";
import { ConstantDouble } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantLong.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { DoubleConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/DoubleConstantExpression.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { FloatConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FloatConstantExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LongConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LongConstantExpression.ts";
import { TypeReferenceDotClassExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import { AnnotationElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationElementValue.ts";
import { AnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReference.ts";
import { AnnotationReferences } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReferences.ts";
import { ElementValueArrayInitializerElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValueArrayInitializerElementValue.ts";
import { ElementValuePair } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePair.ts";
import { ElementValuePairs } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePairs.ts";
import { ElementValues } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValues.ts";
import { ExpressionElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ExpressionElementValue.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { AnnotationConverter } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/AnnotationConverter.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";

const tag = (value: string): number => value.charCodeAt(0);

function converter(): AnnotationConverter {
  return new AnnotationConverter(new TypeMaker(new MemoryLoader()));
}

function expressionValue(value: unknown): ExpressionElementValue {
  assert.ok(value instanceof ExpressionElementValue);
  return value;
}

function javaError(name: string): (error: unknown) => boolean {
  return (error: unknown): boolean => error instanceof Error && error.name === name;
}

test("AnnotationConverter preserves null, scalar, list, and visibility ordering forms", () => {
  const subject = converter();
  assert.equal(subject.convert(null, null), null);

  const empty = subject.convert(new Annotations([]), null);
  assert.ok(empty instanceof AnnotationReferences);
  assert.equal(empty.size(), 0);

  const singleAnnotation = new Annotation("Lpkg/Single;", null);
  const single = subject.convert(new Annotations([singleAnnotation]), null);
  assert.ok(single instanceof AnnotationReference);
  assert.equal(single.getType()?.getInternalName(), "pkg/Single");

  const visible = new Annotation("Lpkg/Visible;", null);
  const invisible = new Annotation("Lpkg/Invisible;", null);
  const combined = subject.convert(
    new Annotations([visible]),
    new Annotations([invisible]),
  );
  assert.ok(combined instanceof AnnotationReferences);
  assert.deepEqual(
    combined.toArray().map((reference) => reference.getType()?.getInternalName()),
    ["pkg/Visible", "pkg/Invisible"],
  );

  const valueOnly = subject.convert(
    new Annotations([
      new Annotation("Lpkg/ValueOnly;", [
        new ClassFileElementValuePair(
          "value",
          new ElementValuePrimitiveType(tag("s"), new ConstantUtf8("x")),
        ),
      ]),
    ]),
    null,
  );
  assert.ok(valueOnly instanceof AnnotationReference);
  assert.ok(valueOnly.getElementValue() instanceof ExpressionElementValue);
  assert.equal(valueOnly.getElementValuePairs(), null);

  const namedOnly = subject.convert(
    new Annotations([
      new Annotation("Lpkg/NamedOnly;", [
        new ClassFileElementValuePair(
          "name",
          new ElementValuePrimitiveType(tag("I"), new ConstantInteger(7)),
        ),
      ]),
    ]),
    null,
  );
  assert.ok(namedOnly instanceof AnnotationReference);
  assert.equal(namedOnly.getElementValue(), null);
  assert.ok(namedOnly.getElementValuePairs() instanceof ElementValuePair);

  const many = subject.convert(
    new Annotations([
      new Annotation("Lpkg/Many;", [
        new ClassFileElementValuePair("a", new ElementValuePrimitiveType(tag("I"), new ConstantInteger(1))),
        new ClassFileElementValuePair("b", new ElementValuePrimitiveType(tag("I"), new ConstantInteger(2))),
      ]),
    ]),
    null,
  );
  assert.ok(many instanceof AnnotationReference);
  const pairs = many.getElementValuePairs();
  assert.ok(pairs instanceof ElementValuePairs);
  assert.deepEqual(pairs.toArray().map((pair) => pair.getName()), ["a", "b"]);
});

test("AnnotationConverter converts every scalar annotation tag with Java widths and types", () => {
  const subject = converter();
  const cases = [
    ["B", new ConstantInteger(-15), IntegerConstantExpression, PrimitiveType.TYPE_BYTE, -15],
    ["D", new ConstantDouble(789.101112), DoubleConstantExpression, PrimitiveType.TYPE_DOUBLE, 789.101112],
    ["F", new ConstantFloat(123.456), FloatConstantExpression, PrimitiveType.TYPE_FLOAT, Math.fround(123.456)],
    ["I", new ConstantInteger(123), IntegerConstantExpression, PrimitiveType.TYPE_INT, 123],
    ["J", new ConstantLong(1234567890123456789n), LongConstantExpression, PrimitiveType.TYPE_LONG, 1234567890123456789n],
    ["S", new ConstantInteger(-16), IntegerConstantExpression, PrimitiveType.TYPE_SHORT, -16],
    ["Z", new ConstantInteger(1), IntegerConstantExpression, PrimitiveType.TYPE_BOOLEAN, 1],
    ["C", new ConstantInteger(65), IntegerConstantExpression, PrimitiveType.TYPE_CHAR, 65],
  ] as const;

  for (const [elementTag, constant, expressionClass, expectedType, expectedValue] of cases) {
    const converted = expressionValue(
      subject.convert(new ElementValuePrimitiveType(tag(elementTag), constant)),
    );
    const expression = converted.getExpression();
    assert.ok(expression instanceof expressionClass);
    assert.equal(expression.getType(), expectedType);
    if (expression instanceof IntegerConstantExpression) {
      assert.equal(expression.getIntegerValue(), expectedValue);
    } else if (expression instanceof LongConstantExpression) {
      assert.equal(expression.getLongValue(), expectedValue);
    } else if (expression instanceof FloatConstantExpression) {
      assert.equal(expression.getFloatValue(), expectedValue);
    } else if (expression instanceof DoubleConstantExpression) {
      assert.equal(expression.getDoubleValue(), expectedValue);
    }
  }

  const string = expressionValue(
    subject.convert(
      new ElementValuePrimitiveType(tag("s"), new ConstantUtf8("str \u0083 \u0909 \u1109")),
    ),
  );
  assert.equal(string.getExpression()?.getStringValue(), "str \u0083 \u0909 \u1109");

  const previous = string;
  assert.equal(
    subject.convert(new ElementValuePrimitiveType(tag("?"), new ConstantInteger(99))),
    previous,
  );
});

test("AnnotationConverter preserves class, enum, nested annotation, and zero/one/many array representations", () => {
  const subject = converter();

  const classValue = expressionValue(
    subject.convert(new ElementValueClassInfo("Ljava/lang/String;")),
  );
  const dotClass = classValue.getExpression();
  assert.ok(dotClass instanceof TypeReferenceDotClassExpression);
  assert.equal(dotClass.getTypeDotClass().getDescriptor(), "Ljava/lang/String;");

  const enumValue = expressionValue(
    subject.convert(
      new ElementValueEnumConstValue("Lpkg/Quality$Level;", "HIGH"),
    ),
  );
  const field = enumValue.getExpression();
  assert.ok(field instanceof FieldReferenceExpression);
  assert.equal(field.getInternalTypeName(), "pkg/Quality$Level");
  assert.equal(field.getName(), "HIGH");
  assert.equal(field.getDescriptor(), "Lpkg/Quality$Level;");

  const nested = subject.convert(
    new ElementValueAnnotationValue(
      new Annotation("Lpkg/Nested;", [
        new ClassFileElementValuePair(
          "value",
          new ElementValuePrimitiveType(tag("s"), new ConstantUtf8("nested")),
        ),
      ]),
    ),
  );
  assert.ok(nested instanceof AnnotationElementValue);
  assert.equal(nested.getType()?.getInternalName(), "pkg/Nested");

  const absent = subject.convert(new ElementValueArrayValue(null));
  assert.ok(absent instanceof ElementValueArrayInitializerElementValue);
  assert.equal(absent.getElementValueArrayInitializer(), null);

  const zero = subject.convert(new ElementValueArrayValue([]));
  assert.ok(zero instanceof ElementValueArrayInitializerElementValue);
  const zeroValues = zero.getElementValueArrayInitializer();
  assert.ok(zeroValues instanceof ElementValues);
  assert.equal(zeroValues.size(), 0);

  const oneSource = new ElementValuePrimitiveType(tag("I"), new ConstantInteger(1));
  const one = subject.convert(new ElementValueArrayValue([oneSource]));
  assert.ok(one instanceof ElementValueArrayInitializerElementValue);
  assert.ok(one.getElementValueArrayInitializer() instanceof ExpressionElementValue);

  const first = new ElementValuePrimitiveType(tag("I"), new ConstantInteger(1));
  const second = new ElementValuePrimitiveType(tag("I"), new ConstantInteger(2));
  const sourceOrder = [first, second];
  const many = subject.convert(new ElementValueArrayValue(sourceOrder));
  assert.ok(many instanceof ElementValueArrayInitializerElementValue);
  const values = many.getElementValueArrayInitializer();
  assert.ok(values instanceof ElementValues);
  assert.deepEqual(
    values.toArray().map((value) => {
      assert.ok(value instanceof ExpressionElementValue);
      const expression = value.getExpression();
      assert.ok(expression instanceof IntegerConstantExpression);
      return expression.getIntegerValue();
    }),
    [1, 2],
  );
  assert.deepEqual(sourceOrder, [first, second]);

  const fresh = converter();
  const unknownMany = fresh.convert(
    new ElementValueArrayValue([
      new ElementValuePrimitiveType(tag("?"), null),
      new ElementValuePrimitiveType(tag("?"), null),
    ]),
  );
  assert.ok(unknownMany instanceof ElementValueArrayInitializerElementValue);
  const unknownValues = unknownMany.getElementValueArrayInitializer();
  assert.ok(unknownValues instanceof ElementValues);
  assert.deepEqual(unknownValues.toArray(), [null, null]);
});

test("AnnotationConverter preserves assertion-disabled descriptors and Java null/cast timing", () => {
  const subject = converter();
  const primitiveDescriptor = subject.convert(
    new Annotations([new Annotation("I", null)]),
    null,
  );
  assert.ok(primitiveDescriptor instanceof AnnotationReference);
  assert.equal(primitiveDescriptor.getType()?.getDescriptor(), "I");

  assert.throws(() => subject.convert(null), javaError("NullPointerException"));
  assert.throws(
    () => subject.convert(new Annotations([null]), null),
    javaError("NullPointerException"),
  );
  assert.throws(
    () => subject.convert(new ElementValuePrimitiveType(tag("I"), null)),
    javaError("NullPointerException"),
  );
  assert.throws(
    () => subject.convert(new ElementValuePrimitiveType(tag("I"), new ConstantUtf8("wrong"))),
    javaError("ClassCastException"),
  );
  assert.throws(
    () => subject.convert(new ElementValueClassInfo(null)),
    javaError("NullPointerException"),
  );
  assert.throws(
    () => subject.convert(new ElementValueArrayValue([null])),
    javaError("NullPointerException"),
  );
  assert.throws(
    () => new AnnotationConverter(null).convert(new ElementValueClassInfo("Ljava/lang/String;")),
    javaError("NullPointerException"),
  );
});
