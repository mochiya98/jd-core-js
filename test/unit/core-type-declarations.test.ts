import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import { InterfaceDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InterfaceDeclaration.ts";
import { TypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclaration.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import type { ReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/ReferenceVisitor.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";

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

class TestTypeDeclaration extends TypeDeclaration {
  public constructor(
    annotationReferences: Reference | null,
    flags: number,
    internalTypeName: string | null,
    name: string | null,
    bodyDeclaration: BodyDeclaration | null,
  ) {
    super(
      annotationReferences,
      flags,
      internalTypeName,
      name,
      bodyDeclaration,
    );
  }

  public accept(_visitor: DeclarationVisitor): void {}
}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.calls.push(["class", declaration]);
  }

  public override visitInterfaceDeclaration(
    declaration: InterfaceDeclaration,
  ): void {
    this.calls.push(["interface", declaration]);
  }
}

test("TypeDeclaration preserves protected construction, fields, and inherited member defaults", () => {
  const annotations = new TestAnnotationReferences();
  const body = new BodyDeclaration("pkg/Base", null as never);
  const declaration = new TestTypeDeclaration(
    annotations,
    0x8000_0001,
    "pkg/Base",
    "Base",
    body,
  );

  assert.equal(declaration.getAnnotationReferences(), annotations);
  assert.equal(declaration.getFlags(), -2_147_483_647);
  assert.equal(declaration.getInternalTypeName(), "pkg/Base");
  assert.equal(declaration.getName(), "Base");
  assert.equal(declaration.getBodyDeclaration(), body);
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
});

test("InterfaceDeclaration preserves both constructors, nullable identities, text, and dispatch", () => {
  const interfaces = ObjectType.TYPE_STRING;
  const simple = new InterfaceDeclaration(
    0x1_0000_0001,
    "pkg/Simple",
    "Simple",
    interfaces,
  );

  assert.equal(simple.getAnnotationReferences(), null);
  assert.equal(simple.getFlags(), 1);
  assert.equal(simple.getInternalTypeName(), "pkg/Simple");
  assert.equal(simple.getName(), "Simple");
  assert.equal(simple.getTypeParameters(), null);
  assert.equal(simple.getInterfaces(), interfaces);
  assert.equal(simple.getBodyDeclaration(), null);
  assert.equal(simple.isClassDeclaration(), false);
  assert.equal(simple.toString(), "InterfaceDeclaration{pkg/Simple}");

  const annotations = new TestAnnotationReferences();
  const typeParameters = new TypeParameter("T");
  const body = new BodyDeclaration("pkg/Full", null as never);
  const full = new InterfaceDeclaration(
    annotations,
    -7,
    "pkg/Full",
    "Full",
    typeParameters,
    null,
    body,
  );

  assert.equal(full.getAnnotationReferences(), annotations);
  assert.equal(full.getFlags(), -7);
  assert.equal(full.getTypeParameters(), typeParameters);
  assert.equal(full.getInterfaces(), null);
  assert.equal(full.getBodyDeclaration(), body);

  const visitor = new RecordingVisitor();
  simple.accept(visitor);
  full.accept(visitor);
  assert.deepEqual(visitor.calls, [
    ["interface", simple],
    ["interface", full],
  ]);
});

test("ClassDeclaration preserves both constructors, inheritance, class predicate, text, and dispatch", () => {
  const body = new BodyDeclaration("pkg/SimpleClass", null as never);
  const simple = new ClassDeclaration(
    0x8000_0001,
    "pkg/SimpleClass",
    "SimpleClass",
    body,
  );

  assert.ok(simple instanceof InterfaceDeclaration);
  assert.ok(simple instanceof TypeDeclaration);
  assert.equal(simple.getAnnotationReferences(), null);
  assert.equal(simple.getFlags(), -2_147_483_647);
  assert.equal(simple.getTypeParameters(), null);
  assert.equal(simple.getSuperType(), null);
  assert.equal(simple.getInterfaces(), null);
  assert.equal(simple.getBodyDeclaration(), body);
  assert.equal(simple.isClassDeclaration(), true);
  assert.equal(simple.toString(), "ClassDeclaration{pkg/SimpleClass}");
  assert.equal(simple.getFirst(), simple);

  const annotations = new TestAnnotationReferences();
  const typeParameters = new TypeParameter("T");
  const superType = ObjectType.TYPE_OBJECT;
  const interfaces = ObjectType.TYPE_STRING;
  const full = new ClassDeclaration(
    annotations,
    17,
    "pkg/FullClass",
    "FullClass",
    typeParameters,
    superType,
    interfaces,
    null,
  );

  assert.equal(full.getAnnotationReferences(), annotations);
  assert.equal(full.getFlags(), 17);
  assert.equal(full.getTypeParameters(), typeParameters);
  assert.equal(full.getSuperType(), superType);
  assert.equal(full.getInterfaces(), interfaces);
  assert.equal(full.getBodyDeclaration(), null);

  const visitor = new RecordingVisitor();
  simple.accept(visitor);
  full.accept(visitor);
  assert.deepEqual(visitor.calls, [
    ["class", simple],
    ["class", full],
  ]);
});

test("type declaration text preserves Java null rendering", () => {
  const interfaceDeclaration = new InterfaceDeclaration(0, null, null, null);
  const classDeclaration = new ClassDeclaration(0, null, null, null);

  assert.equal(interfaceDeclaration.toString(), "InterfaceDeclaration{null}");
  assert.equal(classDeclaration.toString(), "ClassDeclaration{null}");
});
