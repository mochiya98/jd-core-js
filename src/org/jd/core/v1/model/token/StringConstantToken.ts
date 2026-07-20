/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class StringConstantToken implements Token {
  protected text: string | null;
  protected ownerInternalName: string | null;

  public constructor(text: string | null, ownerInternalName: string | null) {
    this.text = text;
    this.ownerInternalName = ownerInternalName;
  }

  public getText(): string | null {
    return this.text;
  }

  public getOwnerInternalName(): string | null {
    return this.ownerInternalName;
  }

  public toString(): string {
    return `StringConstantToken{'${String(this.text)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitStringConstantToken(this);
  }
}
