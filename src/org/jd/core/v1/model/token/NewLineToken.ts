/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class NewLineToken implements Token {
  public static readonly NEWLINE_1 = new NewLineToken(1);
  public static readonly NEWLINE_2 = new NewLineToken(2);

  protected count: number;

  public constructor(count: number) {
    this.count = count | 0;
  }

  public getCount(): number {
    return this.count;
  }

  public toString(): string {
    return `NewLineToken{${this.count}}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitNewLineToken(this);
  }
}
