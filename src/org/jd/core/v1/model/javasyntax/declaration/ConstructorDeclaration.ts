/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Constants } from "../../classfile/Constants.ts";
import type { BaseAnnotationReference } from "../reference/BaseAnnotationReference.ts";
import type { BaseStatement } from "../statement/BaseStatement.ts";
import type { BaseType } from "../type/BaseType.ts";
import type { BaseTypeParameter } from "../type/BaseTypeParameter.ts";
import type { BaseFormalParameter } from "./BaseFormalParameter.ts";
import { BaseMemberDeclaration } from "./BaseMemberDeclaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { MemberDeclaration } from "./MemberDeclaration.ts";

export class ConstructorDeclaration
  extends BaseMemberDeclaration
  implements MemberDeclaration
{
  protected annotationReferences: BaseAnnotationReference | null = null;
  protected flags: number;
  protected typeParameters: BaseTypeParameter | null = null;
  protected formalParameters: BaseFormalParameter | null;
  protected exceptionTypes: BaseType | null = null;
  protected descriptor: string | null;
  protected statements: BaseStatement | null;

  public constructor(
    flags: number,
    formalParameters: BaseFormalParameter | null,
    descriptor: string | null,
    statements: BaseStatement | null,
  );
  public constructor(
    annotationReferences: BaseAnnotationReference | null,
    flags: number,
    typeParameters: BaseTypeParameter | null,
    formalParameters: BaseFormalParameter | null,
    exceptionTypes: BaseType | null,
    descriptor: string | null,
    statements: BaseStatement | null,
  );
  public constructor(
    annotationReferencesOrFlags: BaseAnnotationReference | null | number,
    flagsOrFormalParameters: number | BaseFormalParameter | null,
    typeParametersOrDescriptor: BaseTypeParameter | string | null,
    formalParametersOrStatements: BaseFormalParameter | BaseStatement | null,
    exceptionTypes?: BaseType | null,
    descriptor?: string | null,
    statements?: BaseStatement | null,
  ) {
    super();

    if (arguments.length === 4) {
      this.flags = (annotationReferencesOrFlags as number) | 0;
      this.formalParameters = flagsOrFormalParameters as BaseFormalParameter | null;
      this.descriptor = typeParametersOrDescriptor as string | null;
      this.statements = formalParametersOrStatements as BaseStatement | null;
    } else {
      this.annotationReferences =
        annotationReferencesOrFlags as BaseAnnotationReference | null;
      this.flags = (flagsOrFormalParameters as number) | 0;
      this.typeParameters = typeParametersOrDescriptor as BaseTypeParameter | null;
      this.formalParameters =
        formalParametersOrStatements as BaseFormalParameter | null;
      this.exceptionTypes = exceptionTypes as BaseType | null;
      this.descriptor = descriptor as string | null;
      this.statements = statements as BaseStatement | null;
    }
  }

  public getFlags(): number {
    return this.flags;
  }

  public setFlags(flags: number): void {
    this.flags = flags | 0;
  }

  public isStatic(): boolean {
    return (this.flags & Constants.ACC_STATIC) !== 0;
  }

  public getAnnotationReferences(): BaseAnnotationReference | null {
    return this.annotationReferences;
  }

  public getTypeParameters(): BaseTypeParameter | null {
    return this.typeParameters;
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

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitConstructorDeclaration(this);
  }

  public override toString(): string {
    return `ConstructorDeclaration{${this.descriptor}}`;
  }
}
