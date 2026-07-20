/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import type { EnumConstantReferenceExpression } from "../../../../model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import type { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import type { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import type { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import type { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import type { SuperExpression } from "../../../../model/javasyntax/expression/SuperExpression.ts";
import type { ThisExpression } from "../../../../model/javasyntax/expression/ThisExpression.ts";
import type { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import type { InnerObjectReference } from "../../../../model/javasyntax/reference/InnerObjectReference.ts";
import type { ObjectReference } from "../../../../model/javasyntax/reference/ObjectReference.ts";
import type { BreakStatement } from "../../../../model/javasyntax/statement/BreakStatement.ts";
import type { ByteCodeStatement } from "../../../../model/javasyntax/statement/ByteCodeStatement.ts";
import type { ContinueStatement } from "../../../../model/javasyntax/statement/ContinueStatement.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import type { TypeParameterWithTypeBounds } from "../../../../model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import type { Types } from "../../../../model/javasyntax/type/Types.ts";
import type { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import type { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { LocalVariableMaker } from "../util/LocalVariableMaker.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function castReferenceExpression(
  expression: LocalVariableReferenceExpression,
): ClassFileLocalVariableReferenceExpression {
  if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }
  return expression;
}

export class ChangeFrameOfLocalVariablesVisitor extends AbstractJavaSyntaxVisitor {
  protected localVariableMaker: LocalVariableMaker;

  public constructor(localVariableMaker: LocalVariableMaker) {
    super();
    this.localVariableMaker = localVariableMaker;
  }

  public override visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpression,
  ): void {
    const localVariable = castReferenceExpression(expression).getLocalVariable();
    requireJavaReference(this.localVariableMaker).changeFrame(localVariable);
  }

  public override visitFloatConstantExpression(
    _expression: FloatConstantExpression,
  ): void {}

  public override visitIntegerConstantExpression(
    _expression: IntegerConstantExpression,
  ): void {}

  public override visitConstructorReferenceExpression(
    _expression: ConstructorReferenceExpression,
  ): void {}

  public override visitDoubleConstantExpression(
    _expression: DoubleConstantExpression,
  ): void {}

  public override visitEnumConstantReferenceExpression(
    _expression: EnumConstantReferenceExpression,
  ): void {}

  public override visitLongConstantExpression(
    _expression: LongConstantExpression,
  ): void {}

  public override visitBreakStatement(_statement: BreakStatement): void {}
  public override visitByteCodeStatement(_statement: ByteCodeStatement): void {}
  public override visitContinueStatement(_statement: ContinueStatement): void {}
  public override visitNullExpression(_expression: NullExpression): void {}

  public override visitObjectTypeReferenceExpression(
    _expression: ObjectTypeReferenceExpression,
  ): void {}

  public override visitSuperExpression(_expression: SuperExpression): void {}
  public override visitThisExpression(_expression: ThisExpression): void {}

  public override visitTypeReferenceDotClassExpression(
    _expression: TypeReferenceDotClassExpression,
  ): void {}

  public override visitObjectReference(_reference: ObjectReference): void {}

  public override visitInnerObjectReference(
    _reference: InnerObjectReference,
  ): void {}

  public override visitTypeArguments(_type: TypeArguments): void {}

  public override visitWildcardExtendsTypeArgument(
    _type: WildcardExtendsTypeArgument,
  ): void {}

  public override visitObjectType(_type: ObjectType): void {}
  public override visitInnerObjectType(_type: InnerObjectType): void {}

  public override visitWildcardSuperTypeArgument(
    _type: WildcardSuperTypeArgument,
  ): void {}

  public override visitTypes(_types: Types): void {}

  public override visitTypeParameterWithTypeBounds(
    _type: TypeParameterWithTypeBounds,
  ): void {}
}
