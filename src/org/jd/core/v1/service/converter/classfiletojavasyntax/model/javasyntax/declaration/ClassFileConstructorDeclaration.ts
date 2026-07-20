/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ClassFile } from "../../../../../../model/classfile/ClassFile.ts";
import type { Method } from "../../../../../../model/classfile/Method.ts";
import type { BaseFormalParameter } from "../../../../../../model/javasyntax/declaration/BaseFormalParameter.ts";
import { ConstructorDeclaration } from "../../../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import type { BaseAnnotationReference } from "../../../../../../model/javasyntax/reference/BaseAnnotationReference.ts";
import type { BaseStatement } from "../../../../../../model/javasyntax/statement/BaseStatement.ts";
import type { BaseType } from "../../../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../../../../../model/javasyntax/type/BaseTypeParameter.ts";
import type { Type } from "../../../../../../model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../../../../../model/javasyntax/type/TypeArgument.ts";
import type { ClassFileBodyDeclaration } from "./ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "./ClassFileConstructorOrMethodDeclaration.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireMethod(method: Method | null | undefined): Method {
  if (method === null || method === undefined) {
    throw javaError("NullPointerException");
  }

  return method;
}

function requireClassFile(
  classFile: ClassFile | null | undefined,
): ClassFile {
  if (classFile === null || classFile === undefined) {
    throw javaError("NullPointerException");
  }

  return classFile;
}

export class ClassFileConstructorDeclaration
  extends ConstructorDeclaration
  implements ClassFileConstructorOrMethodDeclaration
{
  protected bodyDeclaration: ClassFileBodyDeclaration | null;
  protected classFile: ClassFile | null;
  protected method: Method;
  protected parameterTypes: BaseType | null;
  protected bindings: Map<string | null, TypeArgument | null> | null;
  protected typeBounds: Map<string | null, BaseType | null> | null;
  protected firstLineNumber: number;

  public constructor(
    bodyDeclaration: ClassFileBodyDeclaration | null,
    classFile: ClassFile | null,
    method: Method,
    annotationReferences: BaseAnnotationReference | null,
    typeParameters: BaseTypeParameter | null,
    parameterTypes: BaseType | null,
    exceptionTypes: BaseType | null,
    bindings: Map<string | null, TypeArgument | null> | null,
    typeBounds: Map<string | null, BaseType | null> | null,
    firstLineNumber: number,
  ) {
    const nonNullMethod = requireMethod(method);
    super(
      annotationReferences,
      nonNullMethod.getAccessFlags(),
      typeParameters,
      null,
      exceptionTypes,
      nonNullMethod.getDescriptor(),
      null,
    );
    this.bodyDeclaration = bodyDeclaration;
    this.classFile = classFile;
    this.method = method;
    this.parameterTypes = parameterTypes;
    this.bindings = bindings;
    this.typeBounds = typeBounds;
    this.firstLineNumber = firstLineNumber | 0;
  }

  public setFormalParameters(
    formalParameters: BaseFormalParameter | null,
  ): void {
    this.formalParameters = formalParameters;
  }

  public setStatements(statements: BaseStatement | null): void {
    this.statements = statements;
  }

  public getBodyDeclaration(): ClassFileBodyDeclaration | null {
    return this.bodyDeclaration;
  }

  public getClassFile(): ClassFile | null {
    return this.classFile;
  }

  public getMethod(): Method {
    return this.method;
  }

  public getParameterTypes(): BaseType | null {
    return this.parameterTypes;
  }

  public getReturnedType(): Type | null {
    return null;
  }

  public getBindings(): Map<string | null, TypeArgument | null> | null {
    return this.bindings;
  }

  public getTypeBounds(): Map<string | null, BaseType | null> | null {
    return this.typeBounds;
  }

  public getFirstLineNumber(): number {
    return this.firstLineNumber;
  }

  public setFirstLineNumber(firstLineNumber: number): void {
    this.firstLineNumber = firstLineNumber | 0;
  }

  public override toString(): string {
    const classFile = requireClassFile(this.classFile);
    return `ClassFileConstructorDeclaration{${classFile.getInternalTypeName()} ${this.descriptor}, firstLineNumber=${this.firstLineNumber}}`;
  }
}
