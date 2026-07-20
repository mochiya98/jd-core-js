/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Reference } from "../reference/Reference.ts";
import type { BaseType } from "../type/BaseType.ts";
import type { BaseTypeParameter } from "../type/BaseTypeParameter.ts";
import type { ObjectType } from "../type/ObjectType.ts";
import type { BodyDeclaration } from "./BodyDeclaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import { InterfaceDeclaration } from "./InterfaceDeclaration.ts";

export class ClassDeclaration extends InterfaceDeclaration {
  protected superType: ObjectType | null = null;

  public constructor(
    flags: number,
    internalName: string | null,
    name: string | null,
    bodyDeclaration: BodyDeclaration | null,
  );
  public constructor(
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    typeParameters: BaseTypeParameter | null,
    superType: ObjectType | null,
    interfaces: BaseType | null,
    bodyDeclaration: BodyDeclaration | null,
  );
  public constructor(
    annotationReferencesOrFlags: Reference | number | null,
    flagsOrInternalName: number | string | null,
    internalNameOrName: string | null,
    nameOrBodyDeclaration: string | BodyDeclaration | null,
    typeParameters?: BaseTypeParameter | null,
    superType?: ObjectType | null,
    interfaces?: BaseType | null,
    bodyDeclaration?: BodyDeclaration | null,
  ) {
    if (arguments.length === 4) {
      super(
        null,
        annotationReferencesOrFlags as number,
        flagsOrInternalName as string | null,
        internalNameOrName,
        null,
        null,
        nameOrBodyDeclaration as BodyDeclaration | null,
      );
      return;
    }

    super(
      annotationReferencesOrFlags as Reference | null,
      flagsOrInternalName as number,
      internalNameOrName,
      nameOrBodyDeclaration as string | null,
      typeParameters ?? null,
      interfaces ?? null,
      bodyDeclaration ?? null,
    );
    this.superType = superType ?? null;
  }

  public getSuperType(): ObjectType | null {
    return this.superType;
  }

  public override isClassDeclaration(): boolean {
    return true;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitClassDeclaration(this);
  }

  public override toString(): string {
    return `ClassDeclaration{${String(this.internalTypeName)}}`;
  }
}
