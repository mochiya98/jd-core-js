/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Constants } from "../../classfile/Constants.ts";
import type { BaseAnnotationReference } from "../reference/BaseAnnotationReference.ts";
import { ElementValue } from "../reference/ElementValue.ts";
import type { BaseStatement } from "../statement/BaseStatement.ts";
import type { BaseType } from "../type/BaseType.ts";
import type { BaseTypeParameter } from "../type/BaseTypeParameter.ts";
import type { Type } from "../type/Type.ts";
import type { BaseFormalParameter } from "./BaseFormalParameter.ts";
import { BaseMemberDeclaration } from "./BaseMemberDeclaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { MemberDeclaration } from "./MemberDeclaration.ts";

export class MethodDeclaration
  extends BaseMemberDeclaration
  implements MemberDeclaration
{
  protected annotationReferences: BaseAnnotationReference | null = null;
  protected flags = 0;
  protected name: string | null = null;
  protected typeParameters: BaseTypeParameter | null = null;
  protected returnedType: Type | null = null;
  protected formalParameters: BaseFormalParameter | null = null;
  protected exceptionTypes: BaseType | null = null;
  protected descriptor: string | null = null;
  protected statements: BaseStatement | null = null;
  protected defaultAnnotationValue: ElementValue | null = null;

  public constructor(
    flags: number,
    name: string | null,
    returnedType: Type | null,
    descriptor: string | null,
  );
  public constructor(
    flags: number,
    name: string | null,
    returnedType: Type | null,
    descriptor: string | null,
    statements: BaseStatement | null,
  );
  public constructor(
    flags: number,
    name: string | null,
    returnedType: Type | null,
    descriptor: string | null,
    defaultAnnotationValue: ElementValue | null,
  );
  public constructor(
    flags: number,
    name: string | null,
    returnedType: Type | null,
    formalParameters: BaseFormalParameter | null,
    descriptor: string | null,
    statements: BaseStatement | null,
  );
  public constructor(
    flags: number,
    name: string | null,
    returnedType: Type | null,
    formalParameters: BaseFormalParameter | null,
    descriptor: string | null,
    defaultAnnotationValue: ElementValue | null,
  );
  public constructor(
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
  );
  public constructor(...args: unknown[]) {
    super();

    if (args.length === 10) {
      this.annotationReferences = args[0] as BaseAnnotationReference | null;
      this.flags = (args[1] as number) | 0;
      this.name = args[2] as string | null;
      this.typeParameters = args[3] as BaseTypeParameter | null;
      this.returnedType = args[4] as Type | null;
      this.formalParameters = args[5] as BaseFormalParameter | null;
      this.exceptionTypes = args[6] as BaseType | null;
      this.descriptor = args[7] as string | null;
      this.statements = args[8] as BaseStatement | null;
      this.defaultAnnotationValue = args[9] as ElementValue | null;
      return;
    }

    this.flags = (args[0] as number) | 0;
    this.name = args[1] as string | null;
    this.returnedType = args[2] as Type | null;

    if (args.length === 4) {
      this.descriptor = args[3] as string | null;
      return;
    }

    if (args.length === 5) {
      this.descriptor = args[3] as string | null;
      this.assignBodyOrDefault(args[4]);
      return;
    }

    this.formalParameters = args[3] as BaseFormalParameter | null;
    this.descriptor = args[4] as string | null;
    this.assignBodyOrDefault(args[5]);
  }

  private assignBodyOrDefault(value: unknown): void {
    if (value instanceof ElementValue) {
      this.defaultAnnotationValue = value;
    } else {
      this.statements = value as BaseStatement | null;
    }
  }

  public getAnnotationReferences(): BaseAnnotationReference | null {
    return this.annotationReferences;
  }

  public getFlags(): number {
    return this.flags;
  }

  public isStatic(): boolean {
    return (this.flags & Constants.ACC_STATIC) !== 0;
  }

  public getName(): string | null {
    return this.name;
  }

  public getTypeParameters(): BaseTypeParameter | null {
    return this.typeParameters;
  }

  public getReturnedType(): Type | null {
    return this.returnedType;
  }

  public getFormalParameters(): BaseFormalParameter | null {
    return this.formalParameters;
  }

  public getExceptionTypes(): BaseType | null {
    return this.exceptionTypes;
  }

  public getDescriptor(): string | null {
    return this.descriptor;
  }

  public getStatements(): BaseStatement | null {
    return this.statements;
  }

  public getDefaultAnnotationValue(): ElementValue | null {
    return this.defaultAnnotationValue;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitMethodDeclaration(this);
  }

  public override toString(): string {
    return `MethodDeclaration{${this.name} ${this.descriptor}}`;
  }
}
