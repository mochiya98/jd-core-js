/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Base } from "../../../util/Base.ts";
import { ObjectType } from "../type/ObjectType.ts";
import { PrimitiveType } from "../type/PrimitiveType.ts";
import type { Type } from "../type/Type.ts";
import type { Expression } from "./Expression.ts";
import { UNKNOWN_LINE_NUMBER } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export abstract class BaseExpression extends Base<Expression> {
  public abstract accept(visitor: ExpressionVisitor): void;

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
}

export abstract class AbstractLineNumberExpression
  extends BaseExpression
  implements Expression
{
  protected lineNumber: number;

  protected constructor();
  protected constructor(lineNumber: number);
  protected constructor(lineNumber: number = UNKNOWN_LINE_NUMBER) {
    super();
    this.lineNumber = lineNumber | 0;
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public abstract getType(): Type;

  public getPriority(): number {
    return 0;
  }
}

export abstract class AbstractLineNumberTypeExpression extends AbstractLineNumberExpression {
  protected type: Type;

  protected constructor(type: Type);
  protected constructor(lineNumber: number, type: Type);
  protected constructor(lineNumberOrType: number | Type, type?: Type) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType);
      this.type = type!;
    } else {
      super();
      this.type = lineNumberOrType;
    }
  }

  public getType(): Type {
    return this.type;
  }

  public setType(type: Type): void {
    this.type = type;
  }
}

export class NoExpression extends AbstractLineNumberTypeExpression {
  public static readonly NO_EXPRESSION: NoExpression = new NoExpression();

  protected constructor() {
    super(PrimitiveType.TYPE_VOID);
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitNoExpression(this);
  }

  public override toString(): string {
    return "NoExpression";
  }
}
