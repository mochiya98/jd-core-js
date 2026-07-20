/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class CharacterConstantToken implements Token {
  protected c: string | null;
  protected ownerInternalName: string | null;

  public constructor(c: string | null, ownerInternalName: string | null) {
    this.c = c;
    this.ownerInternalName = ownerInternalName;
  }

  public getCharacter(): string | null {
    return this.c;
  }

  public getOwnerInternalName(): string | null {
    return this.ownerInternalName;
  }

  public toString(): string {
    return `CharacterConstantToken{'${String(this.c)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitCharacterConstantToken(this);
  }
}
