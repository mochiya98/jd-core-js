/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Annotation } from "../../../../model/classfile/attribute/Annotation.ts";
import { Annotations } from "../../../../model/classfile/attribute/Annotations.ts";
import type { ElementValue as ClassFileElementValue } from "../../../../model/classfile/attribute/ElementValue.ts";
import { ElementValueAnnotationValue } from "../../../../model/classfile/attribute/ElementValueAnnotationValue.ts";
import { ElementValueArrayValue } from "../../../../model/classfile/attribute/ElementValueArrayValue.ts";
import { ElementValueClassInfo } from "../../../../model/classfile/attribute/ElementValueClassInfo.ts";
import { ElementValueEnumConstValue } from "../../../../model/classfile/attribute/ElementValueEnumConstValue.ts";
import { ElementValuePrimitiveType } from "../../../../model/classfile/attribute/ElementValuePrimitiveType.ts";
import type { ElementValueVisitor } from "../../../../model/classfile/attribute/ElementValueVisitor.ts";
import { ConstantDouble } from "../../../../model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../../../model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../../../model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../../../model/classfile/constant/ConstantLong.ts";
import { ConstantUtf8 } from "../../../../model/classfile/constant/ConstantUtf8.ts";
import type { ConstantValue } from "../../../../model/classfile/constant/ConstantValue.ts";
import { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { StringConstantExpression } from "../../../../model/javasyntax/expression/StringConstantExpression.ts";
import { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import { AnnotationElementValue } from "../../../../model/javasyntax/reference/AnnotationElementValue.ts";
import { AnnotationReference } from "../../../../model/javasyntax/reference/AnnotationReference.ts";
import { AnnotationReferences } from "../../../../model/javasyntax/reference/AnnotationReferences.ts";
import type { BaseAnnotationReference } from "../../../../model/javasyntax/reference/BaseAnnotationReference.ts";
import type { ElementValue as JavaSyntaxElementValue } from "../../../../model/javasyntax/reference/ElementValue.ts";
import { ElementValueArrayInitializerElementValue } from "../../../../model/javasyntax/reference/ElementValueArrayInitializerElementValue.ts";
import { ElementValuePair } from "../../../../model/javasyntax/reference/ElementValuePair.ts";
import { ElementValuePairs } from "../../../../model/javasyntax/reference/ElementValuePairs.ts";
import { ElementValues } from "../../../../model/javasyntax/reference/ElementValues.ts";
import { ExpressionElementValue } from "../../../../model/javasyntax/reference/ExpressionElementValue.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { TypeMaker } from "./TypeMaker.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function requireJavaCast<T extends ConstantValue>(
  value: ConstantValue | null,
  constructor: abstract new (...arguments_: never[]) => T,
): T {
  if (value === null) {
    throw javaError("NullPointerException");
  }
  if (!(value instanceof constructor)) {
    throw javaError("ClassCastException");
  }
  return value;
}

const TAG_BYTE = "B".charCodeAt(0);
const TAG_DOUBLE = "D".charCodeAt(0);
const TAG_FLOAT = "F".charCodeAt(0);
const TAG_INT = "I".charCodeAt(0);
const TAG_LONG = "J".charCodeAt(0);
const TAG_SHORT = "S".charCodeAt(0);
const TAG_BOOLEAN = "Z".charCodeAt(0);
const TAG_CHAR = "C".charCodeAt(0);
const TAG_STRING = "s".charCodeAt(0);

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.AnnotationConverter. */
export class AnnotationConverter
  implements
    ElementValueVisitor<
      ElementValuePrimitiveType,
      ElementValueClassInfo,
      ElementValueAnnotationValue,
      ElementValueEnumConstValue,
      ElementValueArrayValue
    >
{
  protected typeMaker: TypeMaker | null;
  protected elementValue: JavaSyntaxElementValue | null = null;

  public constructor(typeMaker: TypeMaker | null) {
    this.typeMaker = typeMaker;
  }

  public convert(
    visibles: Annotations | null,
    invisibles: Annotations | null,
  ): BaseAnnotationReference | null;
  public convert(
    elementValue: ClassFileElementValue | null,
  ): JavaSyntaxElementValue | null;
  public convert(
    first: Annotations | ClassFileElementValue | null,
    second?: Annotations | null,
  ): BaseAnnotationReference | JavaSyntaxElementValue | null {
    if (arguments.length === 1) {
      requireJavaReference(first as ClassFileElementValue | null).accept(this);
      return this.elementValue;
    }

    const visibles = first as Annotations | null;
    const invisibles = second ?? null;

    if (visibles === null) {
      return invisibles === null
        ? null
        : this.convertAnnotations(invisibles);
    }

    if (invisibles === null) {
      return this.convertAnnotations(visibles);
    }

    const references = new AnnotationReferences<AnnotationReference>();
    const visibleAnnotations = requireJavaReference(visibles.getAnnotations());
    const invisibleAnnotations = requireJavaReference(
      invisibles.getAnnotations(),
    );

    for (const annotation of visibleAnnotations) {
      references.add(this.convertAnnotation(annotation));
    }
    for (const annotation of invisibleAnnotations) {
      references.add(this.convertAnnotation(annotation));
    }

    return references;
  }

  protected convertAnnotations(
    annotations: Annotations,
  ): BaseAnnotationReference {
    const values = requireJavaReference(annotations.getAnnotations());

    if (values.length === 1) {
      return this.convertAnnotation(values[0] ?? null);
    }

    const references = new AnnotationReferences<AnnotationReference>(
      values.length,
    );
    for (const annotation of values) {
      references.add(this.convertAnnotation(annotation));
    }
    return references;
  }

  protected convertAnnotation(annotation: Annotation | null): AnnotationReference {
    const source = requireJavaReference(annotation);
    const descriptor = requireJavaReference(source.getDescriptor());
    const objectType = requireJavaReference(this.typeMaker).makeFromDescriptor(
      descriptor,
    );
    const pairs = source.getElementValuePairs();

    if (pairs === null) {
      return new AnnotationReference(objectType);
    }

    if (pairs.length === 1) {
      const pair = requireJavaReference(pairs[0]);
      const elementName = pair.getElementName();
      const converted = this.convert(pair.getElementValue());

      return elementName === "value"
        ? new AnnotationReference(objectType, converted)
        : new AnnotationReference(
            objectType,
            new ElementValuePair(elementName, converted),
          );
    }

    const convertedPairs = new ElementValuePairs(pairs.length);
    for (const pairValue of pairs) {
      const pair = requireJavaReference(pairValue);
      convertedPairs.add(
        new ElementValuePair(
          pair.getElementName(),
          this.convert(pair.getElementValue()),
        ),
      );
    }
    return new AnnotationReference(objectType, convertedPairs);
  }

  public visitElementValuePrimitiveType(
    elementValuePrimitiveType: ElementValuePrimitiveType,
  ): void {
    const source = requireJavaReference(elementValuePrimitiveType);

    switch (source.getType()) {
      case TAG_BYTE:
        this.elementValue = new ExpressionElementValue(
          new IntegerConstantExpression(
            PrimitiveType.TYPE_BYTE,
            requireJavaCast(source.getConstValue(), ConstantInteger).getValue(),
          ),
        );
        break;
      case TAG_DOUBLE:
        this.elementValue = new ExpressionElementValue(
          new DoubleConstantExpression(
            requireJavaCast(source.getConstValue(), ConstantDouble).getValue(),
          ),
        );
        break;
      case TAG_FLOAT:
        this.elementValue = new ExpressionElementValue(
          new FloatConstantExpression(
            requireJavaCast(source.getConstValue(), ConstantFloat).getValue(),
          ),
        );
        break;
      case TAG_INT:
        this.elementValue = new ExpressionElementValue(
          new IntegerConstantExpression(
            PrimitiveType.TYPE_INT,
            requireJavaCast(source.getConstValue(), ConstantInteger).getValue(),
          ),
        );
        break;
      case TAG_LONG:
        this.elementValue = new ExpressionElementValue(
          new LongConstantExpression(
            requireJavaCast(source.getConstValue(), ConstantLong).getValue(),
          ),
        );
        break;
      case TAG_SHORT:
        this.elementValue = new ExpressionElementValue(
          new IntegerConstantExpression(
            PrimitiveType.TYPE_SHORT,
            requireJavaCast(source.getConstValue(), ConstantInteger).getValue(),
          ),
        );
        break;
      case TAG_BOOLEAN:
        this.elementValue = new ExpressionElementValue(
          new IntegerConstantExpression(
            PrimitiveType.TYPE_BOOLEAN,
            requireJavaCast(source.getConstValue(), ConstantInteger).getValue(),
          ),
        );
        break;
      case TAG_CHAR:
        this.elementValue = new ExpressionElementValue(
          new IntegerConstantExpression(
            PrimitiveType.TYPE_CHAR,
            requireJavaCast(source.getConstValue(), ConstantInteger).getValue(),
          ),
        );
        break;
      case TAG_STRING:
        this.elementValue = new ExpressionElementValue(
          new StringConstantExpression(
            requireJavaCast(source.getConstValue(), ConstantUtf8).getValue() as string,
          ),
        );
        break;
    }
  }

  public visitElementValueClassInfo(
    elementValueClassInfo: ElementValueClassInfo,
  ): void {
    const classInfo = requireJavaReference(
      requireJavaReference(elementValueClassInfo).getClassInfo(),
    );
    const objectType = requireJavaReference(this.typeMaker).makeFromDescriptor(
      classInfo,
    );
    this.elementValue = new ExpressionElementValue(
      new TypeReferenceDotClassExpression(objectType),
    );
  }

  public visitElementValueAnnotationValue(
    elementValueAnnotationValue: ElementValueAnnotationValue,
  ): void {
    const annotation = requireJavaReference(
      elementValueAnnotationValue,
    ).getAnnotationValue();
    this.elementValue = new AnnotationElementValue(
      this.convertAnnotation(annotation),
    );
  }

  public visitElementValueEnumConstValue(
    elementValueEnumConstValue: ElementValueEnumConstValue,
  ): void {
    const source = requireJavaReference(elementValueEnumConstValue);
    const descriptor = requireJavaReference(source.getDescriptor());
    const objectType = requireJavaReference(this.typeMaker).makeFromDescriptor(
      descriptor,
    );
    const internalTypeName = descriptor.substring(1, descriptor.length - 1);

    this.elementValue = new ExpressionElementValue(
      new FieldReferenceExpression(
        objectType,
        new ObjectTypeReferenceExpression(objectType),
        internalTypeName,
        source.getConstName() as string,
        descriptor,
      ),
    );
  }

  public visitElementValueArrayValue(
    elementValueArrayValue: ElementValueArrayValue,
  ): void {
    const values = requireJavaReference(elementValueArrayValue).getValues();

    if (values === null) {
      this.elementValue = new ElementValueArrayInitializerElementValue();
      return;
    }

    if (values.length === 1) {
      requireJavaReference(values[0]).accept(this);
      this.elementValue = new ElementValueArrayInitializerElementValue(
        this.elementValue,
      );
      return;
    }

    const convertedValues = new ElementValues(values.length);
    for (const value of values) {
      requireJavaReference(value).accept(this);
      convertedValues.add(this.elementValue as JavaSyntaxElementValue);
    }
    this.elementValue = new ElementValueArrayInitializerElementValue(
      convertedValues,
    );
  }
}
