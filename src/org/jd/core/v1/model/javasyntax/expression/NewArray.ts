/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Type } from "../type/Type.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { BaseExpression } from "./BaseExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class NewArray extends AbstractLineNumberTypeExpression {
  protected dimensionExpressionList: BaseExpression | null;

  public constructor(
    lineNumber: number,
    type: Type,
    dimensionExpressionList: BaseExpression | null,
  ) {
    super(lineNumber, type);
    this.dimensionExpressionList = dimensionExpressionList;
  }

  public override getDimensionExpressionList(): BaseExpression {
    return this.dimensionExpressionList as BaseExpression;
  }

  public setDimensionExpressionList(
    dimensionExpressionList: BaseExpression | null,
  ): void {
    this.dimensionExpressionList = dimensionExpressionList;
  }

  public override getPriority(): number {
    return 0;
  }

  public override isNewArray(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitNewArray(this);
  }

  public override toString(): string {
    return `NewArray{${String(this.type)}}`;
  }
}
