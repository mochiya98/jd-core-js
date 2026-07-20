/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrimitiveType } from "../type/PrimitiveType.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";
import { formatJavaDouble } from "./FloatingPointText.ts";

export class DoubleConstantExpression extends AbstractLineNumberTypeExpression {
  protected value: number;

  public constructor(value: number);
  public constructor(lineNumber: number, value: number);
  public constructor(lineNumberOrValue: number, value?: number) {
    if (arguments.length === 1) {
      super(PrimitiveType.TYPE_DOUBLE);
      this.value = lineNumberOrValue;
    } else {
      super(lineNumberOrValue, PrimitiveType.TYPE_DOUBLE);
      this.value = value!;
    }
  }

  public override getDoubleValue(): number {
    return this.value;
  }

  public override isDoubleConstantExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitDoubleConstantExpression(this);
  }

  public override toString(): string {
    return `DoubleConstantExpression{${formatJavaDouble(this.value)}}`;
  }
}
