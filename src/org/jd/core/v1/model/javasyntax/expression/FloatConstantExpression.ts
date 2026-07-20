/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrimitiveType } from "../type/PrimitiveType.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";
import { formatJavaFloat } from "./FloatingPointText.ts";

export class FloatConstantExpression extends AbstractLineNumberTypeExpression {
  protected value: number;

  public constructor(value: number);
  public constructor(lineNumber: number, value: number);
  public constructor(lineNumberOrValue: number, value?: number) {
    if (arguments.length === 1) {
      super(PrimitiveType.TYPE_FLOAT);
      this.value = Math.fround(lineNumberOrValue);
    } else {
      super(lineNumberOrValue, PrimitiveType.TYPE_FLOAT);
      this.value = Math.fround(value!);
    }
  }

  public override getFloatValue(): number {
    return this.value;
  }

  public override isFloatConstantExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitFloatConstantExpression(this);
  }

  public override toString(): string {
    return `FloatConstantExpression{${formatJavaFloat(this.value)}}`;
  }
}
