/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrimitiveType } from "../type/PrimitiveType.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLineNumberExpression } from "./AbstractLineNumberExpression.ts";
import type { Expression } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class LengthExpression extends AbstractLineNumberExpression {
  protected expression: Expression;

  public constructor(expression: Expression);
  public constructor(lineNumber: number, expression: Expression);
  public constructor(
    lineNumberOrExpression: number | Expression,
    expression?: Expression,
  ) {
    if (typeof lineNumberOrExpression === "number") {
      super(lineNumberOrExpression);
      this.expression = expression!;
    } else {
      super();
      this.expression = lineNumberOrExpression;
    }
  }

  public override getType(): Type {
    return PrimitiveType.TYPE_INT;
  }

  public override getExpression(): Expression {
    return this.expression;
  }

  public setExpression(expression: Expression): void {
    this.expression = expression;
  }

  public override isLengthExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitLengthExpression(this);
  }

  public override toString(): string {
    return `LengthExpression{${String(this.expression)}}`;
  }
}
