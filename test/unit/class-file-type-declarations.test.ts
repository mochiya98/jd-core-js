import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { AnnotationDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AnnotationDeclaration.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import {
  EnumDeclaration,
  type EnumDeclarationConstant,
} from "../../src/org/jd/core/v1/model/javasyntax/declaration/EnumDeclaration.ts";
import { InterfaceDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InterfaceDeclaration.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { AnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReference.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { ClassFileAnnotationDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileAnnotationDeclaration.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileEnumDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import { ClassFileInterfaceDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileInterfaceDeclaration.ts";

class MutableLineBody extends ClassFileBodyDeclaration {
  protected lineNumber: number;

  public constructor(lineNumber: number) {
    super(
      new ClassFile(52, 0, 0, "sample/Body", null, null, null, null, null),
      null,
      null,
      null,
    );
    this.lineNumber = lineNumber | 0;
  }

  public override getFirstLineNumber(): number {
    return this.lineNumber;
  }

  public setLineNumber(lineNumber: number): void {
    this.lineNumber = lineNumber | 0;
  }
}

class ConstantVisitor extends AbstractNopDeclarationVisitor {
  public seen: EnumDeclarationConstant | null = null;

  public override visitEnumDeclarationConstant(
    declaration: EnumDeclarationConstant,
  ): void {
    this.seen = declaration;
  }
}

test("concrete class-file type declarations capture body lines and retain inherited collaborators", () => {
  const annotationReferences = new AnnotationReference(ObjectType.TYPE_OBJECT);
  const typeParameters = new TypeParameter("T");
  const interfaces = ObjectType.TYPE_ITERABLE;
  const body = new MutableLineBody(23);

  const annotation = new ClassFileAnnotationDeclaration(
    annotationReferences,
    0xffff_ffff,
    "sample/Annotation",
    "Annotation",
    body,
  );
  assert.ok(annotation instanceof AnnotationDeclaration);
  assert.equal(annotation.getAnnotationReferences(), annotationReferences);
  assert.equal(annotation.getFlags(), -1);
  assert.equal(annotation.getInternalTypeName(), "sample/Annotation");
  assert.equal(annotation.getName(), "Annotation");
  assert.equal(annotation.getAnnotationDeclarators(), null);
  assert.equal(annotation.getBodyDeclaration(), body);
  assert.equal(annotation.getFirstLineNumber(), 23);
  assert.equal(
    annotation.toString(),
    "ClassFileAnnotationDeclaration{sample/Annotation, firstLineNumber=23}",
  );

  const classDeclaration = new ClassFileClassDeclaration(
    annotationReferences,
    7,
    "sample/Class",
    "Class",
    typeParameters,
    ObjectType.TYPE_OBJECT,
    interfaces,
    body,
  );
  assert.ok(classDeclaration instanceof ClassDeclaration);
  assert.equal(classDeclaration.getAnnotationReferences(), annotationReferences);
  assert.equal(classDeclaration.getTypeParameters(), typeParameters);
  assert.equal(classDeclaration.getSuperType(), ObjectType.TYPE_OBJECT);
  assert.equal(classDeclaration.getInterfaces(), interfaces);
  assert.equal(classDeclaration.getBodyDeclaration(), body);
  assert.equal(classDeclaration.getFirstLineNumber(), 23);
  assert.equal(classDeclaration.isClassDeclaration(), true);
  classDeclaration.setFlags(0x8000_0000);
  assert.equal(classDeclaration.getFlags(), -2_147_483_648);
  assert.equal(
    classDeclaration.toString(),
    "ClassFileClassDeclaration{sample/Class, firstLineNumber=23}",
  );

  const interfaceDeclaration = new ClassFileInterfaceDeclaration(
    annotationReferences,
    9,
    "sample/Interface",
    "Interface",
    typeParameters,
    interfaces,
    body,
  );
  assert.ok(interfaceDeclaration instanceof InterfaceDeclaration);
  assert.equal(interfaceDeclaration.getAnnotationReferences(), annotationReferences);
  assert.equal(interfaceDeclaration.getTypeParameters(), typeParameters);
  assert.equal(interfaceDeclaration.getInterfaces(), interfaces);
  assert.equal(interfaceDeclaration.getBodyDeclaration(), body);
  assert.equal(interfaceDeclaration.getFirstLineNumber(), 23);
  assert.equal(
    interfaceDeclaration.toString(),
    "ClassFileInterfaceDeclaration{sample/Interface, firstLineNumber=23}",
  );

  const enumDeclaration = new ClassFileEnumDeclaration(
    annotationReferences,
    11,
    "sample/Enum",
    "Enum",
    interfaces,
    body,
  );
  assert.ok(enumDeclaration instanceof EnumDeclaration);
  assert.equal(enumDeclaration.getAnnotationReferences(), annotationReferences);
  assert.equal(enumDeclaration.getInterfaces(), interfaces);
  assert.equal(enumDeclaration.getConstants(), null);
  assert.equal(enumDeclaration.getBodyDeclaration(), body);
  assert.equal(enumDeclaration.getFirstLineNumber(), 23);
  enumDeclaration.setFlags(0xffff_fffe);
  assert.equal(enumDeclaration.getFlags(), -2);
  assert.equal(
    enumDeclaration.toString(),
    "ClassFileEnumDeclaration{sample/Enum, firstLineNumber=23}",
  );

  body.setLineNumber(99);
  assert.equal(annotation.getFirstLineNumber(), 23);
  assert.equal(classDeclaration.getFirstLineNumber(), 23);
  assert.equal(interfaceDeclaration.getFirstLineNumber(), 23);
  assert.equal(enumDeclaration.getFirstLineNumber(), 23);

  assert.equal(
    new ClassFileAnnotationDeclaration(null, 0, null, null, null)
      .getFirstLineNumber(),
    0,
  );
  assert.equal(
    new ClassFileClassDeclaration(null, 0, null, null, null, null, null, null)
      .getFirstLineNumber(),
    0,
  );
  assert.equal(
    new ClassFileInterfaceDeclaration(null, 0, null, null, null, null, null)
      .getFirstLineNumber(),
    0,
  );
  assert.equal(
    new ClassFileEnumDeclaration(null, 0, null, null, null, null)
      .getFirstLineNumber(),
    0,
  );
});

test("ClassFileEnumDeclaration replaces constants by identity and exposes ClassFileConstant", () => {
  const enumDeclaration = new ClassFileEnumDeclaration(
    null,
    0,
    "sample/Enum",
    "Enum",
    null,
    null,
  );
  const body = new MutableLineBody(5);
  const constant = new ClassFileEnumDeclaration.ClassFileConstant(
    0xffff_ffff,
    "VALUE",
    0x8000_0000,
    NoExpression.NO_EXPRESSION,
    body,
  );

  assert.ok(constant instanceof EnumDeclaration.Constant);
  assert.equal(constant.getLineNumber(), -1);
  assert.equal(constant.getName(), "VALUE");
  assert.equal(constant.getIndex(), -2_147_483_648);
  assert.equal(constant.getArguments(), NoExpression.NO_EXPRESSION);
  assert.equal(constant.getBodyDeclaration(), body);
  assert.equal(constant.toString(), "ClassFileConstant{VALUE : -2147483648}");

  const constants = [constant];
  enumDeclaration.setConstants(constants);
  assert.equal(enumDeclaration.getConstants(), constants);
  assert.equal(enumDeclaration.getConstants()?.[0], constant);

  const replacement = [
    new ClassFileEnumDeclaration.ClassFileConstant(0, null, 1, null, null),
  ];
  enumDeclaration.setConstants(replacement);
  assert.equal(enumDeclaration.getConstants(), replacement);
  assert.equal(replacement[0]?.toString(), "ClassFileConstant{null : 1}");

  const visitor = new ConstantVisitor();
  constant.accept(visitor);
  assert.equal(visitor.seen, constant);
});
