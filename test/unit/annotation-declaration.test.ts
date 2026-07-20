import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { AnnotationDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AnnotationDeclaration.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { TypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclaration.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import type { ReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/ReferenceVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class TestAnnotationReferences implements Reference {
  public accept(_visitor: ReferenceVisitor): void {}
}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: AnnotationDeclaration[] = [];

  public override visitAnnotationDeclaration(
    declaration: AnnotationDeclaration,
  ): void {
    this.calls.push(declaration);
  }
}

test("AnnotationDeclaration preserves collaborator identity, inherited behavior, text, and dispatch", () => {
  const annotationReferences = new TestAnnotationReferences();
  const annotationDeclarators = new FieldDeclarator("value");
  const bodyDeclaration = new BodyDeclaration("pkg/Marker", null as never);
  const declaration = new AnnotationDeclaration(
    annotationReferences,
    0x8000_0001,
    "pkg/Marker",
    "Marker",
    annotationDeclarators,
    bodyDeclaration,
  );

  assert.ok(declaration instanceof TypeDeclaration);
  assert.equal(declaration.getAnnotationReferences(), annotationReferences);
  assert.equal(declaration.getFlags(), -2_147_483_647);
  assert.equal(declaration.getInternalTypeName(), "pkg/Marker");
  assert.equal(declaration.getName(), "Marker");
  assert.equal(declaration.getAnnotationDeclarators(), annotationDeclarators);
  assert.equal(declaration.getBodyDeclaration(), bodyDeclaration);
  assert.equal(declaration.isClassDeclaration(), false);
  assert.equal(declaration.isList(), false);
  assert.equal(declaration.getFirst(), declaration);
  assert.equal(declaration.getLast(), declaration);
  assert.equal(declaration.size(), 1);
  assertJavaError(() => declaration.getList(), "UnsupportedOperationException");

  const iterator = declaration.iterator();
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), declaration);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");

  assert.equal(declaration.toString(), "AnnotationDeclaration{pkg/Marker}");

  const visitor = new RecordingVisitor();
  declaration.accept(visitor);
  assert.deepEqual(visitor.calls, [declaration]);
});

test("AnnotationDeclaration preserves Java-null collaborators and text", () => {
  const declaration = new AnnotationDeclaration(
    null,
    0,
    null,
    null,
    null,
    null,
  );

  assert.equal(declaration.getAnnotationReferences(), null);
  assert.equal(declaration.getAnnotationDeclarators(), null);
  assert.equal(declaration.getBodyDeclaration(), null);
  assert.equal(declaration.toString(), "AnnotationDeclaration{null}");
});
