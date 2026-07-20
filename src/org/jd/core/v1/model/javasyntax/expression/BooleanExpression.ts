/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrimitiveType } from "../type/PrimitiveType.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLineNumberExpression } from "./AbstractLineNumberExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class BooleanExpression extends AbstractLineNumberExpression {
  public static readonly TRUE = new BooleanExpression(UNKNOWN_LINE_NUMBER, true);
  public static readonly FALSE = new BooleanExpression(UNKNOWN_LINE_NUMBER, false);

  protected value: boolean;

  public constructor(lineNumber: number, value: boolean) {
    super(lineNumber);
    this.value = value;
  }

  public override getType(): Type {
    return PrimitiveType.TYPE_BOOLEAN;
  }

  public isTrue(): boolean {
    return this.value;
  }

  public isFalse(): boolean {
    return !this.value;
  }

  public override isBooleanExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitBooleanExpression(this);
  }

  public override toString(): string {
    return `BooleanExpression{${this.value}}`;
  }
}
