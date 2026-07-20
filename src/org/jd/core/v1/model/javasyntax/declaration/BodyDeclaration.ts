/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseMemberDeclaration } from "./BaseMemberDeclaration.ts";
import type { Declaration } from "./Declaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";

export class BodyDeclaration implements Declaration {
  protected internalTypeName: string;
  protected memberDeclarations: BaseMemberDeclaration;

  public constructor(
    internalTypeName: string,
    memberDeclarations: BaseMemberDeclaration,
  ) {
    this.internalTypeName = internalTypeName;
    this.memberDeclarations = memberDeclarations;
  }

  public getInternalTypeName(): string {
    return this.internalTypeName;
  }

  public getMemberDeclarations(): BaseMemberDeclaration {
    return this.memberDeclarations;
  }

  public accept(visitor: DeclarationVisitor): void {
    visitor.visitBodyDeclaration(this);
  }
}
