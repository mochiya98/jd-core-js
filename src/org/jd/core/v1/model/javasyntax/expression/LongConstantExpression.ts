/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrimitiveType } from "../type/PrimitiveType.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class LongConstantExpression extends AbstractLineNumberTypeExpression {
  protected value: bigint;

  public constructor(value: bigint);
  public constructor(lineNumber: number, value: bigint);
  public constructor(lineNumberOrValue: number | bigint, value?: bigint) {
    if (typeof lineNumberOrValue === "bigint") {
      super(PrimitiveType.TYPE_LONG);
      this.value = BigInt.asIntN(64, lineNumberOrValue);
    } else {
      super(lineNumberOrValue, PrimitiveType.TYPE_LONG);
      this.value = BigInt.asIntN(64, value!);
    }
  }

  public override getLongValue(): bigint {
    return this.value;
  }

  public override isLongConstantExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitLongConstantExpression(this);
  }

  public override toString(): string {
    return `LongConstantExpression{${this.value}}`;
  }
}
