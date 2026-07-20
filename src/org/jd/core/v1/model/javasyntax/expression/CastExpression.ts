/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Type } from "../type/Type.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { Expression } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class CastExpression extends AbstractLineNumberTypeExpression {
  protected expression: Expression;
  protected explicit: boolean;

  public constructor(type: Type, expression: Expression);
  public constructor(lineNumber: number, type: Type, expression: Expression);
  public constructor(
    lineNumber: number,
    type: Type,
    expression: Expression,
    explicit: boolean,
  );
  public constructor(
    lineNumberOrType: number | Type,
    typeOrExpression: Type | Expression,
    expressionOrExplicit?: Expression | boolean,
    explicit = true,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, typeOrExpression as Type);
      this.expression = expressionOrExplicit as Expression;
      this.explicit = explicit;
    } else {
      super(lineNumberOrType);
      this.expression = typeOrExpression as Expression;
      this.explicit = true;
    }
  }

  public override getExpression(): Expression {
    return this.expression;
  }

  public setExpression(expression: Expression): void {
    this.expression = expression;
  }

  public isExplicit(): boolean {
    return this.explicit;
  }

  public setExplicit(explicit: boolean): void {
    this.explicit = explicit;
  }

  public override getPriority(): number {
    return 3;
  }

  public override isCastExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitCastExpression(this);
  }

  public override toString(): string {
    return `CastExpression{cast (${String(this.type)}) ${String(this.expression)}}`;
  }
}
