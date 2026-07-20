/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DeclarationToken } from "./DeclarationToken.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class ReferenceToken extends DeclarationToken {
  protected ownerInternalName: string | null;

  public constructor(
    type: number,
    internalTypeName: string | null,
    name: string | null,
    descriptor: string | null,
    ownerInternalName: string | null,
  ) {
    super(type, internalTypeName, name, descriptor);
    this.ownerInternalName = ownerInternalName;
  }

  public getOwnerInternalName(): string | null {
    return this.ownerInternalName;
  }

  public override toString(): string {
    return `ReferenceToken{'${String(this.name)}'}`;
  }

  public override accept(visitor: TokenVisitor): void {
    visitor.visitReferenceToken(this);
  }
}
