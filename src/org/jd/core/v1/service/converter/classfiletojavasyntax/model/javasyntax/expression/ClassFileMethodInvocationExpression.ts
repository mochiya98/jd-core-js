/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseExpression } from "../../../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../../../../../model/javasyntax/expression/Expression.ts";
import { MethodInvocationExpression } from "../../../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import type { BaseType } from "../../../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../../../../../model/javasyntax/type/BaseTypeParameter.ts";
import type { Type } from "../../../../../../model/javasyntax/type/Type.ts";

export class ClassFileMethodInvocationExpression extends MethodInvocationExpression {
  protected typeParameters: BaseTypeParameter | null;
  protected parameterTypes: BaseType | null;
  protected bound = false;

  public constructor(
    lineNumber: number,
    typeParameters: BaseTypeParameter | null,
    type: Type,
    expression: Expression,
    internalTypeName: string,
    name: string,
    descriptor: string,
    parameterTypes: BaseType | null,
    parameters: BaseExpression | null,
  ) {
    super(
      lineNumber,
      type,
      expression,
      internalTypeName,
      name,
      descriptor,
      parameters,
    );
    this.typeParameters = typeParameters;
    this.parameterTypes = parameterTypes;
  }

  public getTypeParameters(): BaseTypeParameter | null {
    return this.typeParameters;
  }

  public getParameterTypes(): BaseType | null {
    return this.parameterTypes;
  }

  public setParameterTypes(parameterTypes: BaseType | null): void {
    this.parameterTypes = parameterTypes;
  }

  public isBound(): boolean {
    return this.bound;
  }

  public setBound(bound: boolean): void {
    this.bound = bound;
  }
}
