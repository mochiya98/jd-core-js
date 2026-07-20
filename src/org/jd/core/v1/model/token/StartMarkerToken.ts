/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrinterMarkerType } from "../../api/printer/Printer.ts";
import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class StartMarkerToken implements Token {
  public static readonly COMMENT = new StartMarkerToken(
    PrinterMarkerType.COMMENT,
  );
  public static readonly JAVADOC = new StartMarkerToken(
    PrinterMarkerType.JAVADOC,
  );
  public static readonly ERROR = new StartMarkerToken(PrinterMarkerType.ERROR);
  public static readonly IMPORT_STATEMENTS = new StartMarkerToken(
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
    return `StartMarkerToken{'${String(this.type)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitStartMarkerToken(this);
  }
}
