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

export class PostOperatorExpression extends AbstractLineNumberExpression {
  protected operator: string;
  protected expression: Expression;

  public constructor(expression: Expression, operator: string);
  public constructor(lineNumber: number, expression: Expression, operator: string);
  public constructor(
    lineNumberOrExpression: number | Expression,
    expressionOrOperator: Expression | string,
    operator?: string,
  ) {
    if (typeof lineNumberOrExpression === "number") {
      super(lineNumberOrExpression);
      this.expression = expressionOrOperator as Expression;
      this.operator = operator!;
    } else {
      super();
      this.expression = lineNumberOrExpression;
      this.operator = expressionOrOperator as string;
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
    return 1;
  }

  public override isPostOperatorExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitPostOperatorExpression(this);
  }

  public override toString(): string {
    return `PostOperatorExpression{${String(this.expression)} ${String(this.operator)}}`;
  }
}
