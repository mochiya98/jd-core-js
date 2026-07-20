/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrinterMarkerType } from "../../api/printer/Printer.ts";
import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class EndMarkerToken implements Token {
  public static readonly COMMENT = new EndMarkerToken(PrinterMarkerType.COMMENT);
  public static readonly JAVADOC = new EndMarkerToken(PrinterMarkerType.JAVADOC);
  public static readonly ERROR = new EndMarkerToken(PrinterMarkerType.ERROR);
  public static readonly IMPORT_STATEMENTS = new EndMarkerToken(
    PrinterMarkerType.IMPORT_STATEMENTS,
  );

  protected type: number;

  protected constructor(type: number) {
    this.type = type | 0;
  }

  public getType(): number {
    return this.type;
  }

  public toString(): string {
    return `EndMarkerToken{'${String(this.type)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitEndMarkerToken(this);
  }
}
