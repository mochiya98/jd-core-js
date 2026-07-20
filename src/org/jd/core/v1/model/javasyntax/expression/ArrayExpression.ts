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

function javaError(name: string): Error {
  const error = new Error(name);
  error.name = name;
  return error;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

export class ArrayExpression extends AbstractLineNumberTypeExpression {
  protected expression: Expression;
  protected index: Expression;

  public constructor(expression: Expression, index: Expression);
  public constructor(lineNumber: number, expression: Expression, index: Expression);
  public constructor(
    lineNumberOrExpression: number | Expression,
    expressionOrIndex: Expression,
    index?: Expression,
  ) {
    if (typeof lineNumberOrExpression === "number") {
      super(
        lineNumberOrExpression,
        ArrayExpression.createItemType(expressionOrIndex),
      );
      this.expression = expressionOrIndex;
      this.index = index!;
    } else {
      super(ArrayExpression.createItemType(lineNumberOrExpression));
      this.expression = lineNumberOrExpression;
      this.index = expressionOrIndex;
    }
  }

  public override getExpression(): Expression {
    return this.expression;
  }

  public setExpression(expression: Expression): void {
    this.expression = expression;
  }

  public override getIndex(): Expression {
    return this.index;
  }

  public setIndex(index: Expression): void {
    this.index = index;
  }

  public override getPriority(): number {
    return 1;
  }

  protected static createItemType(expression: Expression): Type {
    const type = requireJavaReference(
      requireJavaReference(expression).getType(),
    );
    const dimension = type.getDimension() | 0;

    return type.createType(dimension > 0 ? (dimension - 1) | 0 : 0);
  }

  public override isArrayExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitArrayExpression(this);
  }

  public override toString(): string {
    return `ArrayExpression{${String(this.expression)}[${String(this.index)}]}`;
  }
}
