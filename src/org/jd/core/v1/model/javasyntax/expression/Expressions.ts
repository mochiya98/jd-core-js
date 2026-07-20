/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import { ObjectType } from "../type/ObjectType.ts";
import type { BaseExpression } from "./BaseExpression.ts";
import type { Expression } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";
import { NoExpression } from "./NoExpression.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function isExpression(value: unknown): value is Expression {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) {
    return false;
  }

  const candidate = value as Partial<Record<keyof Expression, unknown>>;

  return (
    typeof candidate.getLineNumber === "function" &&
    typeof candidate.getType === "function" &&
    typeof candidate.getPriority === "function" &&
    typeof candidate.accept === "function"
  );
}

export class Expressions
  extends DefaultList<Expression>
  implements BaseExpression
{
  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<Expression>);
  public constructor(expression: Expression, ...expressions: Expression[]);
  public constructor(
    first?: number | Iterable<Expression> | Expression | null,
    ...expressions: Expression[]
  ) {
    if (arguments.length === 0) {
      super();
      return;
    }

    if (typeof first === "number") {
      super(first);
      return;
    }

    if (arguments.length > 1) {
      super(first as Expression, ...expressions);
      return;
    }

    if (first === null || first === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    if (isExpression(first)) {
      super(1);
      this.add(first);
      return;
    }

    super(first);
  }

  public isArrayExpression(): boolean {
    return false;
  }

  public isBinaryOperatorExpression(): boolean {
    return false;
  }

  public isBooleanExpression(): boolean {
    return false;
  }

  public isCastExpression(): boolean {
    return false;
  }

  public isConstructorInvocationExpression(): boolean {
    return false;
  }

  public isDoubleConstantExpression(): boolean {
    return false;
  }

  public isFieldReferenceExpression(): boolean {
    return false;
  }

  public isFloatConstantExpression(): boolean {
    return false;
  }

  public isIntegerConstantExpression(): boolean {
    return false;
  }

  public isLengthExpression(): boolean {
    return false;
  }

  public isLocalVariableReferenceExpression(): boolean {
    return false;
  }

  public isLongConstantExpression(): boolean {
    return false;
  }

  public isMethodInvocationExpression(): boolean {
    return false;
  }

  public isNewArray(): boolean {
    return false;
  }

  public isNewExpression(): boolean {
    return false;
  }

  public isNewInitializedArray(): boolean {
    return false;
  }

  public isNullExpression(): boolean {
    return false;
  }

  public isObjectTypeReferenceExpression(): boolean {
    return false;
  }

  public isPostOperatorExpression(): boolean {
    return false;
  }

  public isPreOperatorExpression(): boolean {
    return false;
  }

  public isStringConstantExpression(): boolean {
    return false;
  }

  public isSuperConstructorInvocationExpression(): boolean {
    return false;
  }

  public isSuperExpression(): boolean {
    return false;
  }

  public isTernaryOperatorExpression(): boolean {
    return false;
  }

  public isThisExpression(): boolean {
    return false;
  }

  public getDimensionExpressionList(): BaseExpression {
    return NoExpression.NO_EXPRESSION;
  }

  public getParameters(): BaseExpression {
    return NoExpression.NO_EXPRESSION;
  }

  public getCondition(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getExpression(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getTrueExpression(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getFalseExpression(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getIndex(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getLeftExpression(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getRightExpression(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getDescriptor(): string {
    return "";
  }

  public getDoubleValue(): number {
    return 0;
  }

  public getFloatValue(): number {
    return 0;
  }

  public getIntegerValue(): number {
    return 0;
  }

  public getInternalTypeName(): string {
    return "";
  }

  public getLongValue(): bigint {
    return 0n;
  }

  public getName(): string {
    return "";
  }

  public getObjectType(): ObjectType {
    return ObjectType.TYPE_UNDEFINED_OBJECT;
  }

  public getOperator(): string {
    return "";
  }

  public getStringValue(): string {
    return "";
  }

  public accept(visitor: ExpressionVisitor): void {
    visitor.visitExpressions(this);
  }
}
