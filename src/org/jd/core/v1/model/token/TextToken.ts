/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class TextToken implements Token {
  public static readonly AT = new TextToken("@");
  public static readonly COMMA = new TextToken(",");
  public static readonly COLON = new TextToken(":");
  public static readonly COLON_COLON = new TextToken("::");
  public static readonly COMMA_SPACE = new TextToken(", ");
  public static readonly DIAMOND = new TextToken("<>");
  public static readonly DOT = new TextToken(".");
  public static readonly DIMENSION_1 = new TextToken("[]");
  public static readonly DIMENSION_2 = new TextToken("[][]");
  public static readonly INFINITE_FOR = new TextToken(" (;;)");
  public static readonly LEFTRIGHTCURLYBRACKETS = new TextToken("{}");
  public static readonly LEFTROUNDBRACKET = new TextToken("(");
  public static readonly RIGHTROUNDBRACKET = new TextToken(")");
  public static readonly LEFTRIGHTROUNDBRACKETS = new TextToken("()");
  public static readonly LEFTANGLEBRACKET = new TextToken("<");
  public static readonly RIGHTANGLEBRACKET = new TextToken(">");
  public static readonly QUESTIONMARK = new TextToken("?");
  public static readonly QUESTIONMARK_SPACE = new TextToken("? ");
  public static readonly SPACE = new TextToken(" ");
  public static readonly SPACE_AND_SPACE = new TextToken(" & ");
  public static readonly SPACE_ARROW_SPACE = new TextToken(" -> ");
  public static readonly SPACE_COLON_SPACE = new TextToken(" : ");
  public static readonly SPACE_EQUAL_SPACE = new TextToken(" = ");
  public static readonly SPACE_QUESTION_SPACE = new TextToken(" ? ");
  public static readonly SPACE_LEFTROUNDBRACKET = new TextToken(" (");
  public static readonly SEMICOLON = new TextToken(";");
  public static readonly SEMICOLON_SPACE = new TextToken("; ");
  public static readonly VARARGS = new TextToken("... ");
  public static readonly VERTICALLINE = new TextToken("|");
  public static readonly EXCLAMATION = new TextToken("!");

  protected readonly text: string | null;

  public constructor(text: string | null) {
    this.text = text;
  }

  public getText(): string | null {
    return this.text;
  }

  public toString(): string {
    return `TextToken{'${String(this.text)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitTextToken(this);
  }
}
