/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class EndBlockToken implements Token {
  public static readonly END_BLOCK = new EndBlockToken("}");
  public static readonly END_ARRAY_BLOCK = new EndBlockToken("]");
  public static readonly END_ARRAY_INITIALIZER_BLOCK = new EndBlockToken("}");
  public static readonly END_PARAMETERS_BLOCK = new EndBlockToken(")");
  public static readonly END_RESOURCES_BLOCK = new EndBlockToken(")");
  public static readonly END_DECLARATION_OR_STATEMENT_BLOCK = new EndBlockToken(
    "",
  );

  protected text: string | null;

  public constructor(text: string | null) {
    this.text = text;
  }

  public getText(): string | null {
    return this.text;
  }

  public toString(): string {
    return `EndBlockToken{'${String(this.text)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitEndBlockToken(this);
  }
}
