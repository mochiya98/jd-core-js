/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { DiamondTypeArgument } from "../../../../model/javasyntax/type/DiamondTypeArgument.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import type { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import type { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import type { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireValue<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

function castReferenceExpression(
  expression: LocalVariableReferenceExpression | null | undefined,
): ClassFileLocalVariableReferenceExpression | null | undefined {
  if (expression === null || expression === undefined) {
    return expression;
  }

  if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }

  return expression;
}

export class SearchLocalVariableVisitor extends AbstractJavaSyntaxVisitor {
  protected variables = new Set<AbstractLocalVariable>();

  public init(): void {
    this.variables.clear();
  }

  public getVariables(): Set<AbstractLocalVariable> {
    return this.variables;
  }

  public override visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpression,
  ): void {
    const referenceExpression = requireValue(castReferenceExpression(expression));
    const localVariable = requireValue(referenceExpression.getLocalVariable());

    if (!localVariable.isDeclared()) {
      this.variables.add(localVariable);
    }
  }

  public override visitIntegerConstantExpression(
    _expression: IntegerConstantExpression,
  ): void {}

  public override visitTypeArguments(_arguments: TypeArguments): void {}

  public override visitDiamondTypeArgument(
    _argument: DiamondTypeArgument,
  ): void {}

  public override visitWildcardExtendsTypeArgument(
    _argument: WildcardExtendsTypeArgument,
  ): void {}

  public override visitWildcardSuperTypeArgument(
    _argument: WildcardSuperTypeArgument,
  ): void {}

  public override visitWildcardTypeArgument(
    _argument: WildcardTypeArgument,
  ): void {}

  public override visitPrimitiveType(_type: PrimitiveType): void {}

  public override visitObjectType(_type: ObjectType): void {}

  public override visitInnerObjectType(_type: InnerObjectType): void {}

  public override visitGenericType(_type: GenericType): void {}
}
