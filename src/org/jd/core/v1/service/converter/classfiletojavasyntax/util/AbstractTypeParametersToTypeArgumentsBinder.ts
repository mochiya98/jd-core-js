/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import type { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { Types } from "../../../../model/javasyntax/type/Types.ts";
import type { ClassFileConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import type { ClassFileMethodInvocationExpression } from "../model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import type { ClassFileNewExpression } from "../model/javasyntax/expression/ClassFileNewExpression.ts";
import type { ClassFileSuperConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import type { MethodTypes } from "./TypeMaker.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireReference<Value>(value: Value | null | undefined): Value {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

export abstract class AbstractTypeParametersToTypeArgumentsBinder {
  public abstract newConstructorInvocationExpression(
    lineNumber: number,
    objectType: ObjectType,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileConstructorInvocationExpression;

  public abstract newSuperConstructorInvocationExpression(
    lineNumber: number,
    objectType: ObjectType,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileSuperConstructorInvocationExpression;

  public abstract newMethodInvocationExpression(
    lineNumber: number,
    expression: Expression,
    objectType: ObjectType,
    name: string,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileMethodInvocationExpression;

  public abstract newFieldReferenceExpression(
    lineNumber: number,
    type: Type,
    expression: Expression,
    objectType: ObjectType,
    name: string,
    descriptor: string,
  ): FieldReferenceExpression;

  public abstract bindParameterTypesWithArgumentTypes(
    type: Type,
    expression: Expression,
  ): void;

  public updateNewExpression(
    newExpression: ClassFileNewExpression,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): void {
    const parameterTypes = AbstractTypeParametersToTypeArgumentsBinder.clone(
      requireReference(methodTypes).parameterTypes,
    );
    requireReference(newExpression).set(descriptor, parameterTypes, parameters);
  }

  protected static clone(parameterTypes: BaseType | null): BaseType | null {
    if (
      parameterTypes !== null &&
      parameterTypes !== undefined &&
      parameterTypes.isList()
    ) {
      switch (parameterTypes.size()) {
        case 0:
          return null;
        case 1:
          return parameterTypes.getFirst();
        default:
          return new Types(parameterTypes.getList());
      }
    }

    return parameterTypes ?? null;
  }
}
