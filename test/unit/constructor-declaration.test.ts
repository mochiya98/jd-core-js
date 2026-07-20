import assert from "node:assert/strict";
import test from "node:test";

import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { ConstructorDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ConstructorDeclaration.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import { AnnotationReferences } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReferences.ts";
import type { BaseAnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/BaseAnnotationReference.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class MutableConstructorDeclaration extends ConstructorDeclaration {
  public replaceCollaborators(
    annotationReferences: BaseAnnotationReference | null,
    typeParameters: BaseTypeParameter | null,
    formalParameters: BaseFormalParameter | null,
    exceptionTypes: BaseType | null,
    descriptor: string | null,
    statements: BaseStatement | null,
  ): void {
    this.annotationReferences = annotationReferences;
    this.typeParameters = typeParameters;
    this.formalParameters = formalParameters;
    this.exceptionTypes = exceptionTypes;
    this.descriptor = descriptor;
    this.statements = statements;
  }
}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public declaration: ConstructorDeclaration | null = null;
  public count = 0;

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    this.declaration = declaration;
    this.count++;
  }
}

function assertMemberDefaults(declaration: ConstructorDeclaration): void {
  assert.equal(declaration.isClassDeclaration(), false);
  assert.equal(declaration.isList(), false);
  assert.equal(declaration.getFirst(), declaration);
  assert.equal(declaration.getLast(), declaration);
  assert.equal(declaration.size(), 1);
  assertJavaError(() => declaration.getList(), "UnsupportedOperationException");

  const iterator = declaration.iterator();
  assert.equal(iterator.next(), declaration);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
}

test("ConstructorDeclaration preserves constructors, flags, collaborators, member defaults, text, and dispatch", () => {
  const simpleParameters = new FormalParameters();
  const simpleStatements = NoStatement.NO_STATEMENT;
  const simple = new ConstructorDeclaration(
    0x8000_0008,
    simpleParameters,
    "()V",
    simpleStatements,
  );

  assert.equal(simple.getFlags(), -2_147_483_640);
  assert.equal(simple.isStatic(), true);
  assert.equal(simple.getAnnotationReferences(), null);
  assert.equal(simple.getTypeParameters(), null);
  assert.equal(simple.getFormalParameters(), simpleParameters);
  assert.equal(simple.getExceptionTypes(), null);
  assert.equal(simple.getDescriptor(), "()V");
  assert.equal(simple.getStatements(), simpleStatements);
  assert.equal(simple.toString(), "ConstructorDeclaration{()V}");
  assertMemberDefaults(simple);

  const annotationReferences = new AnnotationReferences();
  const typeParameters = new TypeParameters();
  const formalParameters = new FormalParameters();
  const exceptionTypes = new Types();
  const statements = new Statements();
  const full = new MutableConstructorDeclaration(
    annotationReferences,
    Constants.ACC_PUBLIC,
    typeParameters,
    formalParameters,
    exceptionTypes,
    "(I)V",
    statements,
  );

  assert.equal(full.getAnnotationReferences(), annotationReferences);
  assert.equal(full.getFlags(), Constants.ACC_PUBLIC);
  assert.equal(full.isStatic(), false);
  assert.equal(full.getTypeParameters(), typeParameters);
  assert.equal(full.getFormalParameters(), formalParameters);
  assert.equal(full.getExceptionTypes(), exceptionTypes);
  assert.equal(full.getDescriptor(), "(I)V");
  assert.equal(full.getStatements(), statements);

  full.setFlags(0xffff_ffff);
  assert.equal(full.getFlags(), -1);
  assert.equal(full.isStatic(), true);

  full.replaceCollaborators(null, null, null, null, null, null);
  assert.equal(full.getAnnotationReferences(), null);
  assert.equal(full.getTypeParameters(), null);
  assert.equal(full.getFormalParameters(), null);
  assert.equal(full.getExceptionTypes(), null);
  assert.equal(full.getDescriptor(), null);
  assert.equal(full.getStatements(), null);
  assert.equal(full.toString(), "ConstructorDeclaration{null}");

  const visitor = new RecordingVisitor();
  full.accept(visitor);
  assert.equal(visitor.declaration, full);
  assert.equal(visitor.count, 1);
});
