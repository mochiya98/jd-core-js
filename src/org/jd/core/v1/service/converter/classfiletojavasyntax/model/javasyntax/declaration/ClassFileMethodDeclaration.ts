/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ClassFile } from "../../../../../../model/classfile/ClassFile.ts";
import type { Method } from "../../../../../../model/classfile/Method.ts";
import type { BaseFormalParameter } from "../../../../../../model/javasyntax/declaration/BaseFormalParameter.ts";
import { MethodDeclaration } from "../../../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { BaseAnnotationReference } from "../../../../../../model/javasyntax/reference/BaseAnnotationReference.ts";
import type { ElementValue } from "../../../../../../model/javasyntax/reference/ElementValue.ts";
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

export class ClassFileMethodDeclaration
  extends MethodDeclaration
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
    name: string | null,
    returnedType: Type | null,
    parameterTypes: BaseType | null,
    bindings: Map<string | null, TypeArgument | null> | null,
    typeBounds: Map<string | null, BaseType | null> | null,
  );
  public constructor(
    bodyDeclaration: ClassFileBodyDeclaration | null,
    classFile: ClassFile | null,
    method: Method,
    name: string | null,
    returnedType: Type | null,
    parameterTypes: BaseType | null,
    bindings: Map<string | null, TypeArgument | null> | null,
    typeBounds: Map<string | null, BaseType | null> | null,
    firstLineNumber: number,
  );
  public constructor(
    bodyDeclaration: ClassFileBodyDeclaration | null,
    classFile: ClassFile | null,
    method: Method,
    annotationReferences: BaseAnnotationReference | null,
    name: string | null,
    typeParameters: BaseTypeParameter | null,
    returnedType: Type | null,
    parameterTypes: BaseType | null,
    exceptionTypes: BaseType | null,
    defaultAnnotationValue: ElementValue | null,
    bindings: Map<string | null, TypeArgument | null> | null,
    typeBounds: Map<string | null, BaseType | null> | null,
    firstLineNumber: number,
  );
  public constructor(...args: unknown[]) {
    const method = requireMethod(args[2] as Method | null | undefined);
    const complete = args.length === 13;
    const annotationReferences = complete
      ? (args[3] as BaseAnnotationReference | null)
      : null;
    const name = (complete ? args[4] : args[3]) as string | null;
    const typeParameters = complete
      ? (args[5] as BaseTypeParameter | null)
      : null;
    const returnedType = (complete ? args[6] : args[4]) as Type | null;
    const exceptionTypes = complete ? (args[8] as BaseType | null) : null;
    const defaultAnnotationValue = complete
      ? (args[9] as ElementValue | null)
      : null;

    super(
      annotationReferences,
      method.getAccessFlags(),
      name,
      typeParameters,
      returnedType,
      null,
      exceptionTypes,
      method.getDescriptor(),
      null,
      defaultAnnotationValue,
    );

    this.bodyDeclaration = args[0] as ClassFileBodyDeclaration | null;
    this.classFile = args[1] as ClassFile | null;
    this.method = method;
    this.parameterTypes = (complete ? args[7] : args[5]) as BaseType | null;
    this.bindings = (complete ? args[10] : args[6]) as Map<
      string | null,
      TypeArgument | null
    > | null;
    this.typeBounds = (complete ? args[11] : args[7]) as Map<
      string | null,
      BaseType | null
    > | null;
    this.firstLineNumber =
      args.length === 8 ? 0 : ((complete ? args[12] : args[8]) as number) | 0;
  }

  public setFlags(flags: number): void {
    this.flags = flags | 0;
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

  public getBindings(): Map<string | null, TypeArgument | null> | null {
    return this.bindings;
  }

  public getTypeBounds(): Map<string | null, BaseType | null> | null {
    return this.typeBounds;
  }

  public getFirstLineNumber(): number {
    return this.firstLineNumber;
  }

  public override toString(): string {
    return `ClassFileMethodDeclaration{${this.name} ${this.descriptor}, firstLineNumber=${this.firstLineNumber}}`;
  }
}
