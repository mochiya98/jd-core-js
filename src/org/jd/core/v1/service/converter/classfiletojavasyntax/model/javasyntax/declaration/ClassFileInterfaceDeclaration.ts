/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { InterfaceDeclaration } from "../../../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { Reference } from "../../../../../../model/javasyntax/reference/Reference.ts";
import type { BaseType } from "../../../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../../../../../model/javasyntax/type/BaseTypeParameter.ts";
import type { ClassFileBodyDeclaration } from "./ClassFileBodyDeclaration.ts";
import type { ClassFileTypeDeclaration } from "./ClassFileTypeDeclaration.ts";

export class ClassFileInterfaceDeclaration
  extends InterfaceDeclaration
  implements ClassFileTypeDeclaration
{
  protected firstLineNumber: number;

  public constructor(
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    typeParameters: BaseTypeParameter | null,
    interfaces: BaseType | null,
    bodyDeclaration: ClassFileBodyDeclaration | null,
  ) {
    super(
      annotationReferences,
      flags,
      internalName,
      name,
      typeParameters,
      interfaces,
      bodyDeclaration,
    );
    this.firstLineNumber =
      bodyDeclaration === null ? 0 : bodyDeclaration.getFirstLineNumber() | 0;
  }

  public getFirstLineNumber(): number {
    return this.firstLineNumber;
  }

  public override toString(): string {
    return `ClassFileInterfaceDeclaration{${String(this.internalTypeName)}, firstLineNumber=${this.firstLineNumber}}`;
  }
}
