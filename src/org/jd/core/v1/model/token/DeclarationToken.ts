/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrinterDeclarationType } from "../../api/printer/Printer.ts";
import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export class DeclarationToken implements Token {
  public static readonly TYPE = PrinterDeclarationType.TYPE;
  public static readonly FIELD = PrinterDeclarationType.FIELD;
  public static readonly METHOD = PrinterDeclarationType.METHOD;
  public static readonly CONSTRUCTOR = PrinterDeclarationType.CONSTRUCTOR;
  public static readonly PACKAGE = PrinterDeclarationType.PACKAGE;
  public static readonly MODULE = PrinterDeclarationType.MODULE;

  protected type: number;
  protected internalTypeName: string | null;
  protected name: string | null;
  protected descriptor: string | null;

  public constructor(
    type: number,
    internalTypeName: string | null,
    name: string | null,
    descriptor: string | null,
  ) {
    this.type = type | 0;
    this.internalTypeName = internalTypeName;
    this.name = name;
    this.descriptor = descriptor;
  }

  public getType(): number {
    return this.type;
  }

  public getInternalTypeName(): string | null {
    return this.internalTypeName;
  }

  public getName(): string | null {
    return this.name;
  }

  public getDescriptor(): string | null {
    return this.descriptor;
  }

  public toString(): string {
    return `DeclarationToken{declaration='${String(this.name)}'}`;
  }

  public accept(visitor: TokenVisitor): void {
    visitor.visitDeclarationToken(this);
  }
}
