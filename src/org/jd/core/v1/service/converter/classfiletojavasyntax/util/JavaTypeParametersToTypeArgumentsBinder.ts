/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { ClassFileConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileMethodInvocationExpression } from "../model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { AbstractTypeParametersToTypeArgumentsBinder } from "./AbstractTypeParametersToTypeArgumentsBinder.ts";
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

export class JavaTypeParametersToTypeArgumentsBinder extends AbstractTypeParametersToTypeArgumentsBinder {
  public override newConstructorInvocationExpression(
    lineNumber: number,
    objectType: ObjectType,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileConstructorInvocationExpression {
    return new ClassFileConstructorInvocationExpression(
      lineNumber,
      objectType,
      descriptor,
      JavaTypeParametersToTypeArgumentsBinder.clone(
        requireReference(methodTypes).parameterTypes,
      ),
      parameters,
    );
  }

  public override newSuperConstructorInvocationExpression(
    lineNumber: number,
    objectType: ObjectType,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileSuperConstructorInvocationExpression {
    return new ClassFileSuperConstructorInvocationExpression(
      lineNumber,
      objectType,
      descriptor,
      JavaTypeParametersToTypeArgumentsBinder.clone(
        requireReference(methodTypes).parameterTypes,
      ),
      parameters,
    );
  }

  public override newMethodInvocationExpression(
    lineNumber: number,
    expression: Expression,
    objectType: ObjectType,
    name: string,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileMethodInvocationExpression {
    const resolvedMethodTypes = requireReference(methodTypes);

    return new ClassFileMethodInvocationExpression(
      lineNumber,
      resolvedMethodTypes.typeParameters,
      resolvedMethodTypes.returnedType as Type,
      expression,
      requireReference(objectType).getInternalName(),
      name,
      descriptor,
      JavaTypeParametersToTypeArgumentsBinder.clone(
        resolvedMethodTypes.parameterTypes,
      ),
      parameters,
    );
  }

  public override newFieldReferenceExpression(
    lineNumber: number,
    type: Type,
    expression: Expression,
    objectType: ObjectType,
    name: string,
    descriptor: string,
  ): FieldReferenceExpression {
    return new FieldReferenceExpression(
      lineNumber,
      type,
      expression,
      requireReference(objectType).getInternalName(),
      name,
      descriptor,
    );
  }

  public override bindParameterTypesWithArgumentTypes(
    _type: Type,
    _expression: Expression,
  ): void {}
}
