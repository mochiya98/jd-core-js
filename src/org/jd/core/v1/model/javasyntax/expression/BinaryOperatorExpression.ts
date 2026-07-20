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

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    const error = new Error();
    error.name = "NullPointerException";
    throw error;
  }

  return value;
}

export class BinaryOperatorExpression extends AbstractLineNumberTypeExpression {
  protected leftExpression: Expression;
  protected operator: string;
  protected rightExpression: Expression;
  protected priority: number;

  public constructor(
    lineNumber: number,
    type: Type,
    leftExpression: Expression,
    operator: string,
    rightExpression: Expression,
    priority: number,
  ) {
    super(lineNumber, type);
    this.operator = operator;
    this.leftExpression = leftExpression;
    this.rightExpression = rightExpression;
    this.priority = priority | 0;
  }

  public override getLeftExpression(): Expression {
    return this.leftExpression;
  }

  public setLeftExpression(leftExpression: Expression): void {
    this.leftExpression = leftExpression;
  }

  public override getOperator(): string {
    return this.operator;
  }

  public setOperator(operator: string): void {
    this.operator = operator;
  }

  public override getRightExpression(): Expression {
    return this.rightExpression;
  }

  public setRightExpression(rightExpression: Expression): void {
    this.rightExpression = rightExpression;
  }

  public override getPriority(): number {
    return this.priority;
  }

  public setPriority(priority: number): void {
    this.priority = priority | 0;
  }

  public override isBinaryOperatorExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitBinaryOperatorExpression(this);
  }

  public override toString(): string {
    const leftText = String(requireJavaReference(this.leftExpression).toString());
    const operatorText = String(this.operator);
    const rightText = String(requireJavaReference(this.rightExpression).toString());
    return `BinaryOperatorExpression{${leftText} ${operatorText} ${rightText}}`;
  }
}
