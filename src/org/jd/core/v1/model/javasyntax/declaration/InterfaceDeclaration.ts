/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Reference } from "../reference/Reference.ts";
import type { BaseType } from "../type/BaseType.ts";
import type { BaseTypeParameter } from "../type/BaseTypeParameter.ts";
import type { BodyDeclaration } from "./BodyDeclaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import { TypeDeclaration } from "./TypeDeclaration.ts";

export class InterfaceDeclaration extends TypeDeclaration {
  protected typeParameters: BaseTypeParameter | null = null;
  protected interfaces: BaseType | null = null;

  public constructor(
    flags: number,
    internalName: string | null,
    name: string | null,
    interfaces: BaseType | null,
  );
  public constructor(
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    typeParameters: BaseTypeParameter | null,
    interfaces: BaseType | null,
    bodyDeclaration: BodyDeclaration | null,
  );
  public constructor(
    annotationReferencesOrFlags: Reference | number | null,
    flagsOrInternalName: number | string | null,
    internalNameOrName: string | null,
    nameOrInterfaces: string | BaseType | null,
    typeParameters?: BaseTypeParameter | null,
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
      );
      this.interfaces = nameOrInterfaces as BaseType | null;
      return;
    }

    super(
      annotationReferencesOrFlags as Reference | null,
      flagsOrInternalName as number,
      internalNameOrName,
      nameOrInterfaces as string | null,
      bodyDeclaration ?? null,
    );
    this.typeParameters = typeParameters ?? null;
    this.interfaces = interfaces ?? null;
  }

  public getTypeParameters(): BaseTypeParameter | null {
    return this.typeParameters;
  }

  public getInterfaces(): BaseType | null {
    return this.interfaces;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitInterfaceDeclaration(this);
  }

  public override toString(): string {
    return `InterfaceDeclaration{${String(this.internalTypeName)}}`;
  }
}
