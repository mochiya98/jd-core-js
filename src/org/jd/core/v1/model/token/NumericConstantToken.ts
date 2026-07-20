/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class NumericConstantToken implements Token {
  protected text: string | null;

  public constructor(text: string | null) {
    this.text = text;
  }

  public getText(): string | null {
    return this.text;
  }

  public toString(): string {
    return `NumericConstantToken{'${String(this.text)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitNumericConstantToken(this);
  }
}
