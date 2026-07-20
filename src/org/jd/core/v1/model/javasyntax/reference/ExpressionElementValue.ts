/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Expression } from "../expression/Expression.ts";
import { ElementValue } from "./ElementValue.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";

export class ExpressionElementValue extends ElementValue {
  protected expression: Expression | null;

  public constructor(expression: Expression | null) {
    super();
    this.expression = expression;
  }

  public getExpression(): Expression | null {
    return this.expression;
  }

  public setExpression(expression: Expression | null): void {
    this.expression = expression;
  }

  public override accept(visitor: ReferenceVisitor): void {
    visitor.visitExpressionElementValue(this);
  }

  public override toString(): string {
    return `ExpressionElementValue{${String(this.expression)}}`;
  }
}
