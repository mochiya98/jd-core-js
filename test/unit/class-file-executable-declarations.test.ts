import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { ConstructorDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ConstructorDeclaration.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { StaticInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { AnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReference.ts";
import { ExpressionElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ExpressionElementValue.ts";
import { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileStaticInitializerDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileStaticInitializerDeclaration.ts";

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public constructorDeclaration: ConstructorDeclaration | null = null;
  public methodDeclaration: MethodDeclaration | null = null;
  public staticInitializerDeclaration: StaticInitializerDeclaration | null = null;

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    this.constructorDeclaration = declaration;
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    this.methodDeclaration = declaration;
  }

  public override visitStaticInitializerDeclaration(
    declaration: StaticInitializerDeclaration,
  ): void {
    this.staticInitializerDeclaration = declaration;
  }
}

function createClassFile(internalTypeName = "sample/Owner"): ClassFile {
  return new ClassFile(
    52,
    0,
    0,
    internalTypeName,
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
}

function createBody(classFile: ClassFile): ClassFileBodyDeclaration {
  return new ClassFileBodyDeclaration(classFile, null, null, null);
}

test("ClassFileConstructorDeclaration retains collaborators and mutable executable state", () => {
  const classFile = createClassFile();
  const body = createBody(classFile);
  const method = new Method(0xffff_ffff, "<init>", "(I)V", null, null);
  const annotationReferences = new AnnotationReference(ObjectType.TYPE_OBJECT);
  const typeParameters = new TypeParameter("T");
  const parameterTypes = ObjectType.TYPE_STRING;
  const exceptionTypes = ObjectType.TYPE_THROWABLE;
  const bindings = new Map([["T", new GenericType("T")]]);
  const typeBounds = new Map([["T", ObjectType.TYPE_OBJECT]]);
  const declaration = new ClassFileConstructorDeclaration(
    body,
    classFile,
    method,
    annotationReferences,
    typeParameters,
    parameterTypes,
    exceptionTypes,
    bindings,
    typeBounds,
    0x8000_0000,
  );
  const protocol: ClassFileConstructorOrMethodDeclaration = declaration;

  assert.ok(declaration instanceof ConstructorDeclaration);
  assert.equal(protocol, declaration);
  assert.equal(declaration.getAnnotationReferences(), annotationReferences);
  assert.equal(declaration.getFlags(), -1);
  assert.equal(declaration.getTypeParameters(), typeParameters);
  assert.equal(declaration.getFormalParameters(), null);
  assert.equal(declaration.getExceptionTypes(), exceptionTypes);
  assert.equal(declaration.getDescriptor(), "(I)V");
  assert.equal(declaration.getStatements(), null);
  assert.equal(declaration.getBodyDeclaration(), body);
  assert.equal(declaration.getClassFile(), classFile);
  assert.equal(declaration.getMethod(), method);
  assert.equal(declaration.getParameterTypes(), parameterTypes);
  assert.equal(declaration.getReturnedType(), null);
  assert.equal(declaration.getBindings(), bindings);
  assert.equal(declaration.getTypeBounds(), typeBounds);
  assert.equal(declaration.getFirstLineNumber(), -2_147_483_648);

  const formalParameters = new FormalParameter(ObjectType.TYPE_STRING, "value");
  const statements = new CommentStatement("body");
  declaration.setFormalParameters(formalParameters);
  declaration.setStatements(statements);
  declaration.setFlags(0xffff_fffe);
  declaration.setFirstLineNumber(0xffff_ffff);
  assert.equal(declaration.getFormalParameters(), formalParameters);
  assert.equal(declaration.getStatements(), statements);
  assert.equal(declaration.getFlags(), -2);
  assert.equal(declaration.getFirstLineNumber(), -1);
  assert.equal(
    declaration.toString(),
    "ClassFileConstructorDeclaration{sample/Owner (I)V, firstLineNumber=-1}",
  );

  const visitor = new RecordingVisitor();
  declaration.accept(visitor);
  assert.equal(visitor.constructorDeclaration, declaration);
});

test("ClassFileMethodDeclaration preserves all three constructor forms", () => {
  const classFile = createClassFile();
  const body = createBody(classFile);
  const method = new Method(0x8000_0001, "work", "(Ljava/lang/String;)I", null, null);
  const bindings = new Map([["T", new GenericType("T")]]);
  const typeBounds = new Map([["T", ObjectType.TYPE_OBJECT]]);

  const minimal = new ClassFileMethodDeclaration(
    body,
    classFile,
    method,
    "work",
    ObjectType.TYPE_INTEGER,
    ObjectType.TYPE_STRING,
    bindings,
    typeBounds,
  );
  assert.ok(minimal instanceof MethodDeclaration);
  assert.equal(minimal.getAnnotationReferences(), null);
  assert.equal(minimal.getFlags(), -2_147_483_647);
  assert.equal(minimal.getName(), "work");
  assert.equal(minimal.getTypeParameters(), null);
  assert.equal(minimal.getReturnedType(), ObjectType.TYPE_INTEGER);
  assert.equal(minimal.getFormalParameters(), null);
  assert.equal(minimal.getExceptionTypes(), null);
  assert.equal(minimal.getDescriptor(), "(Ljava/lang/String;)I");
  assert.equal(minimal.getStatements(), null);
  assert.equal(minimal.getDefaultAnnotationValue(), null);
  assert.equal(minimal.getBodyDeclaration(), body);
  assert.equal(minimal.getClassFile(), classFile);
  assert.equal(minimal.getMethod(), method);
  assert.equal(minimal.getParameterTypes(), ObjectType.TYPE_STRING);
  assert.equal(minimal.getBindings(), bindings);
  assert.equal(minimal.getTypeBounds(), typeBounds);
  assert.equal(minimal.getFirstLineNumber(), 0);

  const withLine = new ClassFileMethodDeclaration(
    body,
    classFile,
    method,
    "work",
    ObjectType.TYPE_INTEGER,
    ObjectType.TYPE_STRING,
    bindings,
    typeBounds,
    0xffff_ffff,
  );
  assert.equal(withLine.getFirstLineNumber(), -1);

  const annotationReferences = new AnnotationReference(ObjectType.TYPE_OBJECT);
  const typeParameters = new TypeParameter("T");
  const exceptionTypes = ObjectType.TYPE_THROWABLE;
  const defaultAnnotationValue = new ExpressionElementValue(
    NoExpression.NO_EXPRESSION,
  );
  const complete = new ClassFileMethodDeclaration(
    body,
    classFile,
    method,
    annotationReferences,
    "work",
    typeParameters,
    ObjectType.TYPE_INTEGER,
    ObjectType.TYPE_STRING,
    exceptionTypes,
    defaultAnnotationValue,
    bindings,
    typeBounds,
    0x8000_0000,
  );
  assert.equal(complete.getAnnotationReferences(), annotationReferences);
  assert.equal(complete.getTypeParameters(), typeParameters);
  assert.equal(complete.getExceptionTypes(), exceptionTypes);
  assert.equal(complete.getDefaultAnnotationValue(), defaultAnnotationValue);
  assert.equal(complete.getFirstLineNumber(), -2_147_483_648);

  const formalParameters = new FormalParameter(ObjectType.TYPE_STRING, "value");
  const statements = new CommentStatement("body");
  complete.setFlags(0xffff_fffe);
  complete.setFormalParameters(formalParameters);
  complete.setStatements(statements);
  assert.equal(complete.getFlags(), -2);
  assert.equal(complete.getFormalParameters(), formalParameters);
  assert.equal(complete.getStatements(), statements);
  assert.equal(
    complete.toString(),
    "ClassFileMethodDeclaration{work (Ljava/lang/String;)I, firstLineNumber=-2147483648}",
  );

  const visitor = new RecordingVisitor();
  complete.accept(visitor);
  assert.equal(visitor.methodDeclaration, complete);
});

test("ClassFileStaticInitializerDeclaration preserves no-op protocol methods and both constructor forms", () => {
  const classFile = createClassFile();
  const body = createBody(classFile);
  const method = new Method(-1, "<clinit>", "()V", null, null);
  const bindings = new Map([["T", new GenericType("T")]]);
  const typeBounds = new Map([["T", ObjectType.TYPE_OBJECT]]);
  const declaration = new ClassFileStaticInitializerDeclaration(
    body,
    classFile,
    method,
    bindings,
    typeBounds,
    0x8000_0000,
  );

  assert.ok(declaration instanceof StaticInitializerDeclaration);
  assert.equal(declaration.getDescriptor(), "()V");
  assert.equal(declaration.getStatements(), null);
  assert.equal(declaration.getFlags(), 0);
  assert.equal(declaration.getClassFile(), classFile);
  assert.equal(declaration.getMethod(), method);
  assert.equal(declaration.getTypeParameters(), null);
  assert.equal(declaration.getParameterTypes(), null);
  assert.equal(declaration.getReturnedType(), null);
  assert.equal(declaration.getBodyDeclaration(), body);
  assert.equal(declaration.getBindings(), bindings);
  assert.equal(declaration.getTypeBounds(), typeBounds);
  assert.equal(declaration.getFirstLineNumber(), -2_147_483_648);

  const ignoredFormalParameters = new FormalParameter(
    ObjectType.TYPE_STRING,
    "ignored",
  );
  declaration.setFlags(-1);
  declaration.setFormalParameters(ignoredFormalParameters);
  assert.equal(declaration.getFlags(), 0);

  const statements = new CommentStatement("replacement");
  declaration.setStatements(statements);
  declaration.setFirstLineNumber(0xffff_ffff);
  assert.equal(declaration.getStatements(), statements);
  assert.equal(declaration.getFirstLineNumber(), -1);
  assert.equal(
    declaration.toString(),
    "ClassFileConstructorDeclaration{()V, firstLineNumber=-1}",
  );

  const initialStatements = new CommentStatement("initial");
  const withStatements = new ClassFileStaticInitializerDeclaration(
    body,
    classFile,
    method,
    bindings,
    typeBounds,
    7,
    initialStatements,
  );
  assert.equal(withStatements.getStatements(), initialStatements);

  const visitor = new RecordingVisitor();
  declaration.accept(visitor);
  assert.equal(visitor.staticInitializerDeclaration, declaration);
});

test("concrete class-file executable declarations retain Java null failure timing", () => {
  const classFile = createClassFile();
  const method = new Method(0, "<init>", "()V", null, null);
  const declaration = new ClassFileConstructorDeclaration(
    null,
    null,
    method,
    null,
    null,
    null,
    null,
    null,
    null,
    0,
  );

  assert.throws(
    () => declaration.toString(),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
  assert.throws(
    () =>
      new ClassFileMethodDeclaration(
        null,
        classFile,
        null as unknown as Method,
        "work",
        null,
        null,
        null,
        null,
      ),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
});
