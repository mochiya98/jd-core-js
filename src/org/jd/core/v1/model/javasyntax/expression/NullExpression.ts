/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Type } from "../type/Type.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class NullExpression extends AbstractLineNumberTypeExpression {
  public constructor(type: Type);
  public constructor(lineNumber: number, type: Type);
  public constructor(lineNumberOrType: number | Type, type?: Type) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, type!);
    } else {
      super(lineNumberOrType);
    }
  }

  public override isNullExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitNullExpression(this);
  }

  public override toString(): string {
    return `NullExpression{type=${String(this.type)}}`;
  }
}
