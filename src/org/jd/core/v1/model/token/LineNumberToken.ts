/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { UNKNOWN_LINE_NUMBER } from "../../api/printer/Printer.ts";
import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class LineNumberToken implements Token {
  public static readonly UNKNOWN_LINE_NUMBER = new LineNumberToken(
    UNKNOWN_LINE_NUMBER,
  );

  protected lineNumber: number;

  public constructor(lineNumber: number) {
    this.lineNumber = lineNumber | 0;
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public toString(): string {
    return `LineNumberToken{${this.lineNumber}}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitLineNumberToken(this);
  }
}
