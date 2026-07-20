/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class StartBlockToken implements Token {
  public static readonly START_BLOCK = new StartBlockToken("{");
  public static readonly START_ARRAY_BLOCK = new StartBlockToken("[");
  public static readonly START_ARRAY_INITIALIZER_BLOCK = new StartBlockToken("{");
  public static readonly START_PARAMETERS_BLOCK = new StartBlockToken("(");
  public static readonly START_RESOURCES_BLOCK = new StartBlockToken("(");
  public static readonly START_DECLARATION_OR_STATEMENT_BLOCK =
    new StartBlockToken("");

  protected text: string | null;

  protected constructor(text: string | null) {
    this.text = text;
  }

  public getText(): string | null {
    return this.text;
  }

  public toString(): string {
    return `StartBlockToken{'${String(this.text)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitStartBlockToken(this);
  }
}
