/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class KeywordToken implements Token {
  protected keyword: string | null;

  public constructor(keyword: string | null) {
    this.keyword = keyword;
  }

  public getKeyword(): string | null {
    return this.keyword;
  }

  public toString(): string {
    return `KeywordToken{'${String(this.keyword)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitKeywordToken(this);
  }
}
