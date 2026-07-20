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

export class ParenthesesExpression extends AbstractLineNumberExpression {
  protected expression: Expression;

  public constructor(expression: Expression) {
    super(requireExpression(expression).getLineNumber());
    this.expression = expression;
  }

  public override getType(): Type {
    return requireExpression(this.expression).getType();
  }

  public override getExpression(): Expression {
    return this.expression;
  }

  public setExpression(expression: Expression): void {
    this.expression = expression;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitParenthesesExpression(this);
  }
}
