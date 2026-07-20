/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Type } from "../type/Type.ts";
import { AbstractLineNumberExpression } from "./AbstractLineNumberExpression.ts";
import type { Expression } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

function requireExpression(expression: Expression): Expression {
  if (expression === null || expression === undefined) {
    const error = new Error();
    error.name = "NullPointerException";
    throw error;
  }

  return expression;
}

export class PreOperatorExpression extends AbstractLineNumberExpression {
  protected operator: string;
  protected expression: Expression;

  public constructor(operator: string, expression: Expression);
  public constructor(lineNumber: number, operator: string, expression: Expression);
  public constructor(
    lineNumberOrOperator: number | string,
    operatorOrExpression: string | Expression,
    expression?: Expression,
  ) {
    if (typeof lineNumberOrOperator === "number") {
      super(lineNumberOrOperator);
      this.operator = operatorOrExpression as string;
      this.expression = expression!;
    } else {
      super();
      this.operator = lineNumberOrOperator;
      this.expression = operatorOrExpression as Expression;
    }
  }

  public override getOperator(): string {
    return this.operator;
  }

  public override getExpression(): Expression {
    return this.expression;
  }

  public setExpression(expression: Expression): void {
    this.expression = expression;
  }

  public override getType(): Type {
    return requireExpression(this.expression).getType();
  }

  public override getPriority(): number {
    return 2;
  }

  public override isPreOperatorExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitPreOperatorExpression(this);
  }

  public override toString(): string {
    return `PreOperatorExpression{${String(this.operator)} ${String(this.expression)}}`;
  }
}
