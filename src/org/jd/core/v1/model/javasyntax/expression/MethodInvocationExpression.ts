/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseTypeArgument } from "../type/BaseTypeArgument.ts";
import type { Type } from "../type/Type.ts";
import type { BaseExpression } from "./BaseExpression.ts";
import type { Expression } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";
import { MethodReferenceExpression } from "./MethodReferenceExpression.ts";

export class MethodInvocationExpression extends MethodReferenceExpression {
  protected nonWildcardTypeArguments: BaseTypeArgument | null = null;
  protected parameters: BaseExpression | null;

  public constructor(
    type: Type,
    expression: Expression,
    internalTypeName: string,
    name: string,
    descriptor: string,
  );
  public constructor(
    lineNumber: number,
    type: Type,
    expression: Expression,
    internalTypeName: string,
    name: string,
    descriptor: string,
  );
  public constructor(
    type: Type,
    expression: Expression,
    internalTypeName: string,
    name: string,
    descriptor: string,
    parameters: BaseExpression | null,
  );
  public constructor(
    lineNumber: number,
    type: Type,
    expression: Expression,
    internalTypeName: string,
    name: string,
    descriptor: string,
    parameters: BaseExpression | null,
  );
  public constructor(
    lineNumberOrType: number | Type,
    typeOrExpression: Type | Expression,
    expressionOrInternalTypeName: Expression | string,
    internalTypeNameOrName: string,
    nameOrDescriptor: string,
    descriptorOrParameters?: string | BaseExpression | null,
    parameters?: BaseExpression | null,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(
        lineNumberOrType,
        typeOrExpression as Type,
        expressionOrInternalTypeName as Expression,
        internalTypeNameOrName,
        nameOrDescriptor,
        descriptorOrParameters as string,
      );
      this.parameters =
        arguments.length === 7 ? (parameters as BaseExpression | null) : null;
    } else {
      super(
        lineNumberOrType,
        typeOrExpression as Expression,
        expressionOrInternalTypeName as string,
        internalTypeNameOrName,
        nameOrDescriptor,
      );
      this.parameters =
        arguments.length === 6
          ? (descriptorOrParameters as BaseExpression | null)
          : null;
    }
  }

  public getNonWildcardTypeArguments(): BaseTypeArgument | null {
    return this.nonWildcardTypeArguments;
  }

  public setNonWildcardTypeArguments(
    nonWildcardTypeArguments: BaseTypeArgument | null,
  ): void {
    this.nonWildcardTypeArguments = nonWildcardTypeArguments;
  }

  public override getParameters(): BaseExpression {
    return this.parameters as BaseExpression;
  }

  public setParameters(parameters: BaseExpression | null): void {
    this.parameters = parameters;
  }

  public override getPriority(): number {
    return 1;
  }

  public override isMethodInvocationExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitMethodInvocationExpression(this);
  }

  public override toString(): string {
    return `MethodInvocationExpression{call ${String(this.expression)} . ${String(this.name)}(${String(this.descriptor)})}`;
  }
}
