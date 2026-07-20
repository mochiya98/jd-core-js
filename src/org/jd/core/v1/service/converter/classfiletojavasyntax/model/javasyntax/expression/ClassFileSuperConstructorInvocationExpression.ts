/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseExpression } from "../../../../../../model/javasyntax/expression/BaseExpression.ts";
import { SuperConstructorInvocationExpression } from "../../../../../../model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import type { BaseType } from "../../../../../../model/javasyntax/type/BaseType.ts";
import type { ObjectType } from "../../../../../../model/javasyntax/type/ObjectType.ts";

export class ClassFileSuperConstructorInvocationExpression extends SuperConstructorInvocationExpression {
  protected parameterTypes: BaseType | null;

  public constructor(
    lineNumber: number,
    type: ObjectType,
    descriptor: string,
    parameterTypes: BaseType | null,
    parameters: BaseExpression | null,
  ) {
    super(lineNumber, type, descriptor, parameters);
    this.parameterTypes = parameterTypes;
  }

  public getParameterTypes(): BaseType | null {
    return this.parameterTypes;
  }

  public setParameterTypes(parameterTypes: BaseType | null): void {
    this.parameterTypes = parameterTypes;
  }
}
