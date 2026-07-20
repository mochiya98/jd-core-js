/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ObjectType } from "../type/ObjectType.ts";
import { PrimitiveType } from "../type/PrimitiveType.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLineNumberExpression } from "./AbstractLineNumberExpression.ts";
import type { Expression } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class InstanceOfExpression extends AbstractLineNumberExpression {
  protected expression: Expression;
  protected instanceOfType: Type;

  public constructor(expression: Expression, instanceOfType: ObjectType);
  public constructor(lineNumber: number, expression: Expression, instanceOfType: Type);
  public constructor(
    lineNumberOrExpression: number | Expression,
    expressionOrType: Expression | Type,
    instanceOfType?: Type,
  ) {
    if (typeof lineNumberOrExpression === "number") {
      super(lineNumberOrExpression);
      this.expression = expressionOrType as Expression;
      this.instanceOfType = instanceOfType!;
    } else {
      super();
      this.expression = lineNumberOrExpression;
      this.instanceOfType = expressionOrType as Type;
    }
  }

  public override getExpression(): Expression {
    return this.expression;
  }

  public setExpression(expression: Expression): void {
    this.expression = expression;
  }

  public getInstanceOfType(): Type {
    return this.instanceOfType;
  }

  public override getType(): Type {
    return PrimitiveType.TYPE_BOOLEAN;
  }

  public override getPriority(): number {
    return 8;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitInstanceOfExpression(this);
  }
}
