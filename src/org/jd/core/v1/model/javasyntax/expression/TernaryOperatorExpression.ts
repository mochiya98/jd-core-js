/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Type } from "../type/Type.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { Expression } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class TernaryOperatorExpression extends AbstractLineNumberTypeExpression {
  protected condition: Expression;
  protected trueExpression: Expression;
  protected falseExpression: Expression;

  public constructor(
    type: Type,
    condition: Expression,
    trueExpression: Expression,
    falseExpression: Expression,
  );
  public constructor(
    lineNumber: number,
    type: Type,
    condition: Expression,
    trueExpression: Expression,
    falseExpression: Expression,
  );
  public constructor(
    lineNumberOrType: number | Type,
    typeOrCondition: Type | Expression,
    conditionOrTrueExpression: Expression,
    trueOrFalseExpression: Expression,
    falseExpression?: Expression,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, typeOrCondition as Type);
      this.condition = conditionOrTrueExpression;
      this.trueExpression = trueOrFalseExpression;
      this.falseExpression = falseExpression!;
    } else {
      super(lineNumberOrType);
      this.condition = typeOrCondition as Expression;
      this.trueExpression = conditionOrTrueExpression;
      this.falseExpression = trueOrFalseExpression;
    }
  }

  public override getCondition(): Expression {
    return this.condition;
  }

  public setCondition(condition: Expression): void {
    this.condition = condition;
  }

  public override getTrueExpression(): Expression {
    return this.trueExpression;
  }

  public setTrueExpression(trueExpression: Expression): void {
    this.trueExpression = trueExpression;
  }

  public override getFalseExpression(): Expression {
    return this.falseExpression;
  }

  public setFalseExpression(falseExpression: Expression): void {
    this.falseExpression = falseExpression;
  }

  public override getPriority(): number {
    return 15;
  }

  public override isTernaryOperatorExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitTernaryOperatorExpression(this);
  }

  public override toString(): string {
    return `TernaryOperatorExpression{${String(this.condition)} ? ${String(this.trueExpression)} : ${String(this.falseExpression)}}`;
  }
}
