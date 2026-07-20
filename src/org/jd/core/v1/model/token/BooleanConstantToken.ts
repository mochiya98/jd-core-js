/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class BooleanConstantToken implements Token {
  protected value: boolean;

  public constructor(value: boolean) {
    this.value = value;
  }

  public getValue(): boolean {
    return this.value;
  }

  public toString(): string {
    return `BooleanConstantToken{'${String(this.value)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitBooleanConstantToken(this);
  }
}
