import assert from "node:assert/strict";
import test from "node:test";

import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { AnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReference.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";

class DerivedClassFileFieldDeclaration extends ClassFileFieldDeclaration {}

test("ClassFileFieldDeclaration preserves all four constructor forms and inherited ownership", () => {
  const firstDeclarator = new FieldDeclarator("first");
  const withoutLine = new ClassFileFieldDeclaration(
    0xffff_ffff,
    PrimitiveType.TYPE_INT,
    firstDeclarator,
  );

  assert.equal(withoutLine.getAnnotationReferences(), null);
  assert.equal(withoutLine.getFlags(), -1);
  assert.equal(withoutLine.getType(), PrimitiveType.TYPE_INT);
  assert.equal(withoutLine.getFieldDeclarators(), firstDeclarator);
  assert.equal(firstDeclarator.getFieldDeclaration(), withoutLine);
  assert.equal(withoutLine.getFirstLineNumber(), 0);

  const secondDeclarator = new FieldDeclarator("second");
  const withLine = new ClassFileFieldDeclaration(
    7,
    PrimitiveType.TYPE_LONG,
    secondDeclarator,
    0xffff_ffff,
  );
  assert.equal(withLine.getAnnotationReferences(), null);
  assert.equal(withLine.getFirstLineNumber(), -1);
  assert.equal(secondDeclarator.getFieldDeclaration(), withLine);

  const annotation = new AnnotationReference(ObjectType.TYPE_OBJECT);
  const thirdDeclarator = new FieldDeclarator("third");
  const withAnnotation = new ClassFileFieldDeclaration(
    annotation,
    9,
    PrimitiveType.TYPE_BYTE,
    thirdDeclarator,
  );
  assert.equal(withAnnotation.getAnnotationReferences(), annotation);
  assert.equal(withAnnotation.getFirstLineNumber(), 0);
  assert.equal(thirdDeclarator.getFieldDeclaration(), withAnnotation);

  const fourthDeclarator = new FieldDeclarator("fourth");
  const withAnnotationAndLine = new ClassFileFieldDeclaration(
    annotation,
    11,
    PrimitiveType.TYPE_SHORT,
    fourthDeclarator,
    0x8000_0000,
  );
  assert.equal(withAnnotationAndLine.getAnnotationReferences(), annotation);
  assert.equal(withAnnotationAndLine.getFirstLineNumber(), -2_147_483_648);
  assert.equal(fourthDeclarator.getFieldDeclaration(), withAnnotationAndLine);

  withAnnotationAndLine.setFirstLineNumber(0xffff_fffe);
  assert.equal(withAnnotationAndLine.getFirstLineNumber(), -2);
});

test("ClassFileFieldDeclaration preserves Java equality, signed hash arithmetic, and text", () => {
  const annotationLeft = new AnnotationReference(ObjectType.TYPE_OBJECT);
  const annotationRight = new AnnotationReference(ObjectType.TYPE_OBJECT);
  const left = new ClassFileFieldDeclaration(
    annotationLeft,
    -1,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("value"),
    -2,
  );
  const equal = new ClassFileFieldDeclaration(
    annotationRight,
    -1,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("value"),
    -2,
  );
  const differentLine = new ClassFileFieldDeclaration(
    annotationRight,
    -1,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("value"),
    -1,
  );
  const derived = new DerivedClassFileFieldDeclaration(
    new AnnotationReference(ObjectType.TYPE_OBJECT),
    -1,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("value"),
    -2,
  );
  const base = new FieldDeclaration(
    annotationRight,
    -1,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("value"),
  );

  assert.equal(left.equals(left), true);
  assert.equal(left.equals(equal), true);
  assert.equal(equal.equals(left), true);
  assert.equal(left.equals(differentLine), false);
  assert.equal(left.equals(derived), true);
  assert.equal(derived.equals(left), true);
  assert.equal(left.equals(base), false);
  assert.equal(left.hashCode(), equal.hashCode());

  const baseHash = base.hashCode();
  const expectedHash =
    (Math.imul(31, (65_247_265 + baseHash) | 0) - 2) | 0;
  assert.equal(left.hashCode(), expectedHash);
  assert.equal(
    left.toString(),
    "ClassFileFieldDeclaration{PrimitiveType{primitive=int} FieldDeclarator{value}, firstLineNumber=-2}",
  );
});

test("ClassFileFieldDeclaration retains Java null text and inherited null failure timing", () => {
  const declaration = new ClassFileFieldDeclaration(
    null,
    0,
    null,
    new FieldDeclarator(null),
    0,
  );

  assert.equal(
    declaration.toString(),
    "ClassFileFieldDeclaration{null FieldDeclarator{null}, firstLineNumber=0}",
  );
  assert.throws(
    () => declaration.hashCode(),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
});
