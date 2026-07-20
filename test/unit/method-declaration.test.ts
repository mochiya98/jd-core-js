import assert from "node:assert/strict";
import test from "node:test";

import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import type { BaseAnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/BaseAnnotationReference.ts";
import { AnnotationReferences } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReferences.ts";
import { ExpressionElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ExpressionElementValue.ts";
import type { ElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValue.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class MutableMethodDeclaration extends MethodDeclaration {
  public replaceState(
    annotationReferences: BaseAnnotationReference | null,
    flags: number,
    name: string | null,
    typeParameters: BaseTypeParameter | null,
    returnedType: Type | null,
    formalParameters: BaseFormalParameter | null,
    exceptionTypes: BaseType | null,
    descriptor: string | null,
    statements: BaseStatement | null,
    defaultAnnotationValue: ElementValue | null,
  ): void {
    this.annotationReferences = annotationReferences;
    this.flags = flags | 0;
    this.name = name;
    this.typeParameters = typeParameters;
    this.returnedType = returnedType;
    this.formalParameters = formalParameters;
    this.exceptionTypes = exceptionTypes;
    this.descriptor = descriptor;
    this.statements = statements;
    this.defaultAnnotationValue = defaultAnnotationValue;
  }
}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public declaration: MethodDeclaration | null = null;
  public count = 0;

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    this.declaration = declaration;
    this.count++;
  }
}

function assertMemberDefaults(declaration: MethodDeclaration): void {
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

test("MethodDeclaration preserves all constructors, nullable collaborators, flags, text, member defaults, and dispatch", () => {
  const basic = new MethodDeclaration(
    0x8000_0008,
    "basic",
    PrimitiveType.TYPE_VOID,
    "()V",
  );

  assert.equal(basic.getAnnotationReferences(), null);
  assert.equal(basic.getFlags(), -2_147_483_640);
  assert.equal(basic.isStatic(), true);
  assert.equal(basic.getName(), "basic");
  assert.equal(basic.getTypeParameters(), null);
  assert.equal(basic.getReturnedType(), PrimitiveType.TYPE_VOID);
  assert.equal(basic.getFormalParameters(), null);
  assert.equal(basic.getExceptionTypes(), null);
  assert.equal(basic.getDescriptor(), "()V");
  assert.equal(basic.getStatements(), null);
  assert.equal(basic.getDefaultAnnotationValue(), null);
  assert.equal(basic.toString(), "MethodDeclaration{basic ()V}");
  assertMemberDefaults(basic);

  const body = NoStatement.NO_STATEMENT;
  const withBody = new MethodDeclaration(
    Constants.ACC_PUBLIC,
    "withBody",
    PrimitiveType.TYPE_VOID,
    "()V",
    body,
  );
  assert.equal(withBody.getStatements(), body);
  assert.equal(withBody.getDefaultAnnotationValue(), null);

  const defaultValue = new ExpressionElementValue(null);
  const withDefault = new MethodDeclaration(
    Constants.ACC_PUBLIC,
    "withDefault",
    PrimitiveType.TYPE_INT,
    "()I",
    defaultValue,
  );
  assert.equal(withDefault.getStatements(), null);
  assert.equal(withDefault.getDefaultAnnotationValue(), defaultValue);

  const bodyParameters = new FormalParameters();
  const statements = new Statements();
  const withParametersAndBody = new MethodDeclaration(
    Constants.ACC_PRIVATE,
    "withParametersAndBody",
    PrimitiveType.TYPE_VOID,
    bodyParameters,
    "(I)V",
    statements,
  );
  assert.equal(withParametersAndBody.getFormalParameters(), bodyParameters);
  assert.equal(withParametersAndBody.getStatements(), statements);
  assert.equal(withParametersAndBody.getDefaultAnnotationValue(), null);

  const defaultParameters = new FormalParameters();
  const parameterDefaultValue = new ExpressionElementValue(null);
  const withParametersAndDefault = new MethodDeclaration(
    Constants.ACC_PUBLIC,
    "withParametersAndDefault",
    PrimitiveType.TYPE_INT,
    defaultParameters,
    "(I)I",
    parameterDefaultValue,
  );
  assert.equal(withParametersAndDefault.getFormalParameters(), defaultParameters);
  assert.equal(withParametersAndDefault.getStatements(), null);
  assert.equal(
    withParametersAndDefault.getDefaultAnnotationValue(),
    parameterDefaultValue,
  );

  const annotationReferences = new AnnotationReferences();
  const typeParameters = new TypeParameters();
  const formalParameters = new FormalParameters();
  const exceptionTypes = new Types();
  const fullStatements = new Statements();
  const fullDefaultValue = new ExpressionElementValue(null);
  const full = new MutableMethodDeclaration(
    annotationReferences,
    Constants.ACC_PUBLIC,
    "full",
    typeParameters,
    PrimitiveType.TYPE_INT,
    formalParameters,
    exceptionTypes,
    "(I)I",
    fullStatements,
    fullDefaultValue,
  );

  assert.equal(full.getAnnotationReferences(), annotationReferences);
  assert.equal(full.getFlags(), Constants.ACC_PUBLIC);
  assert.equal(full.isStatic(), false);
  assert.equal(full.getName(), "full");
  assert.equal(full.getTypeParameters(), typeParameters);
  assert.equal(full.getReturnedType(), PrimitiveType.TYPE_INT);
  assert.equal(full.getFormalParameters(), formalParameters);
  assert.equal(full.getExceptionTypes(), exceptionTypes);
  assert.equal(full.getDescriptor(), "(I)I");
  assert.equal(full.getStatements(), fullStatements);
  assert.equal(full.getDefaultAnnotationValue(), fullDefaultValue);

  full.replaceState(null, 0xffff_ffff, null, null, null, null, null, null, null, null);
  assert.equal(full.getAnnotationReferences(), null);
  assert.equal(full.getFlags(), -1);
  assert.equal(full.isStatic(), true);
  assert.equal(full.getName(), null);
  assert.equal(full.getTypeParameters(), null);
  assert.equal(full.getReturnedType(), null);
  assert.equal(full.getFormalParameters(), null);
  assert.equal(full.getExceptionTypes(), null);
  assert.equal(full.getDescriptor(), null);
  assert.equal(full.getStatements(), null);
  assert.equal(full.getDefaultAnnotationValue(), null);
  assert.equal(full.toString(), "MethodDeclaration{null null}");

  const visitor = new RecordingVisitor();
  full.accept(visitor);
  assert.equal(visitor.declaration, full);
  assert.equal(visitor.count, 1);
});
