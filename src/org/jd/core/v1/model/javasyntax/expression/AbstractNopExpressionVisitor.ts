/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseExpression } from "./BaseExpression.ts";
import type { Expression } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export abstract class AbstractNopExpressionVisitor<
  ArrayExpressionValue extends Expression = Expression,
  BinaryOperatorExpressionValue extends Expression = Expression,
  BooleanExpressionValue extends Expression = Expression,
  CastExpressionValue extends Expression = Expression,
  CommentExpressionValue extends Expression = Expression,
  ConstructorInvocationExpressionValue extends Expression = Expression,
  ConstructorReferenceExpressionValue extends Expression = Expression,
  DoubleConstantExpressionValue extends Expression = Expression,
  EnumConstantReferenceExpressionValue extends Expression = Expression,
  ExpressionsValue extends BaseExpression = BaseExpression,
  FieldReferenceExpressionValue extends Expression = Expression,
  FloatConstantExpressionValue extends Expression = Expression,
  IntegerConstantExpressionValue extends Expression = Expression,
  InstanceOfExpressionValue extends Expression = Expression,
  LambdaFormalParametersExpressionValue extends Expression = Expression,
  LambdaIdentifiersExpressionValue extends Expression = Expression,
  LengthExpressionValue extends Expression = Expression,
  LocalVariableReferenceExpressionValue extends Expression = Expression,
  LongConstantExpressionValue extends Expression = Expression,
  MethodInvocationExpressionValue extends Expression = Expression,
  MethodReferenceExpressionValue extends Expression = Expression,
  NewArrayValue extends Expression = Expression,
  NewExpressionValue extends Expression = Expression,
  NewInitializedArrayValue extends Expression = Expression,
  NoExpressionValue extends Expression = Expression,
  NullExpressionValue extends Expression = Expression,
  ObjectTypeReferenceExpressionValue extends Expression = Expression,
  ParenthesesExpressionValue extends Expression = Expression,
  PostOperatorExpressionValue extends Expression = Expression,
  PreOperatorExpressionValue extends Expression = Expression,
  StringConstantExpressionValue extends Expression = Expression,
  SuperConstructorInvocationExpressionValue extends Expression = Expression,
  SuperExpressionValue extends Expression = Expression,
  TernaryOperatorExpressionValue extends Expression = Expression,
  ThisExpressionValue extends Expression = Expression,
  TypeReferenceDotClassExpressionValue extends Expression = Expression,
> implements
    ExpressionVisitor<
      ArrayExpressionValue,
      BinaryOperatorExpressionValue,
      BooleanExpressionValue,
      CastExpressionValue,
      CommentExpressionValue,
      ConstructorInvocationExpressionValue,
      ConstructorReferenceExpressionValue,
      DoubleConstantExpressionValue,
      EnumConstantReferenceExpressionValue,
      ExpressionsValue,
      FieldReferenceExpressionValue,
      FloatConstantExpressionValue,
      IntegerConstantExpressionValue,
      InstanceOfExpressionValue,
      LambdaFormalParametersExpressionValue,
      LambdaIdentifiersExpressionValue,
      LengthExpressionValue,
      LocalVariableReferenceExpressionValue,
      LongConstantExpressionValue,
      MethodInvocationExpressionValue,
      MethodReferenceExpressionValue,
      NewArrayValue,
      NewExpressionValue,
      NewInitializedArrayValue,
      NoExpressionValue,
      NullExpressionValue,
      ObjectTypeReferenceExpressionValue,
      ParenthesesExpressionValue,
      PostOperatorExpressionValue,
      PreOperatorExpressionValue,
      StringConstantExpressionValue,
      SuperConstructorInvocationExpressionValue,
      SuperExpressionValue,
      TernaryOperatorExpressionValue,
      ThisExpressionValue,
      TypeReferenceDotClassExpressionValue
    >
{
  public visitArrayExpression(_expression: ArrayExpressionValue): void {}
  public visitBinaryOperatorExpression(
    _expression: BinaryOperatorExpressionValue,
  ): void {}
  public visitBooleanExpression(_expression: BooleanExpressionValue): void {}
  public visitCastExpression(_expression: CastExpressionValue): void {}
  public visitCommentExpression(_expression: CommentExpressionValue): void {}
  public visitConstructorInvocationExpression(
    _expression: ConstructorInvocationExpressionValue,
  ): void {}
  public visitConstructorReferenceExpression(
    _expression: ConstructorReferenceExpressionValue,
  ): void {}
  public visitDoubleConstantExpression(
    _expression: DoubleConstantExpressionValue,
  ): void {}
  public visitEnumConstantReferenceExpression(
    _expression: EnumConstantReferenceExpressionValue,
  ): void {}
  public visitExpressions(_expression: ExpressionsValue): void {}
  public visitFieldReferenceExpression(
    _expression: FieldReferenceExpressionValue,
  ): void {}
  public visitFloatConstantExpression(
    _expression: FloatConstantExpressionValue,
  ): void {}
  public visitIntegerConstantExpression(
    _expression: IntegerConstantExpressionValue,
  ): void {}
  public visitInstanceOfExpression(
    _expression: InstanceOfExpressionValue,
  ): void {}
  public visitLambdaFormalParametersExpression(
    _expression: LambdaFormalParametersExpressionValue,
  ): void {}
  public visitLambdaIdentifiersExpression(
    _expression: LambdaIdentifiersExpressionValue,
  ): void {}
  public visitLengthExpression(_expression: LengthExpressionValue): void {}
  public visitLocalVariableReferenceExpression(
    _expression: LocalVariableReferenceExpressionValue,
  ): void {}
  public visitLongConstantExpression(
    _expression: LongConstantExpressionValue,
  ): void {}
  public visitMethodInvocationExpression(
    _expression: MethodInvocationExpressionValue,
  ): void {}
  public visitMethodReferenceExpression(
    _expression: MethodReferenceExpressionValue,
  ): void {}
  public visitNewArray(_expression: NewArrayValue): void {}
  public visitNewExpression(_expression: NewExpressionValue): void {}
  public visitNewInitializedArray(
    _expression: NewInitializedArrayValue,
  ): void {}
  public visitNoExpression(_expression: NoExpressionValue): void {}
  public visitNullExpression(_expression: NullExpressionValue): void {}
  public visitObjectTypeReferenceExpression(
    _expression: ObjectTypeReferenceExpressionValue,
  ): void {}
  public visitParenthesesExpression(
    _expression: ParenthesesExpressionValue,
  ): void {}
  public visitPostOperatorExpression(
    _expression: PostOperatorExpressionValue,
  ): void {}
  public visitPreOperatorExpression(_expression: PreOperatorExpressionValue): void {}
  public visitStringConstantExpression(
    _expression: StringConstantExpressionValue,
  ): void {}
  public visitSuperConstructorInvocationExpression(
    _expression: SuperConstructorInvocationExpressionValue,
  ): void {}
  public visitSuperExpression(_expression: SuperExpressionValue): void {}
  public visitTernaryOperatorExpression(
    _expression: TernaryOperatorExpressionValue,
  ): void {}
  public visitThisExpression(_expression: ThisExpressionValue): void {}
  public visitTypeReferenceDotClassExpression(
    _expression: TypeReferenceDotClassExpressionValue,
  ): void {}
}
