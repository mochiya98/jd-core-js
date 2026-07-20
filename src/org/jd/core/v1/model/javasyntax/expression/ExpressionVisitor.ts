/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseExpression } from "./BaseExpression.ts";
import type { Expression } from "./Expression.ts";

export interface ExpressionVisitor<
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
> {
  visitArrayExpression(expression: ArrayExpressionValue): void;
  visitBinaryOperatorExpression(expression: BinaryOperatorExpressionValue): void;
  visitBooleanExpression(expression: BooleanExpressionValue): void;
  visitCastExpression(expression: CastExpressionValue): void;
  visitCommentExpression(expression: CommentExpressionValue): void;
  visitConstructorInvocationExpression(
    expression: ConstructorInvocationExpressionValue,
  ): void;
  visitConstructorReferenceExpression(
    expression: ConstructorReferenceExpressionValue,
  ): void;
  visitDoubleConstantExpression(expression: DoubleConstantExpressionValue): void;
  visitEnumConstantReferenceExpression(
    expression: EnumConstantReferenceExpressionValue,
  ): void;
  visitExpressions(expression: ExpressionsValue): void;
  visitFieldReferenceExpression(expression: FieldReferenceExpressionValue): void;
  visitFloatConstantExpression(expression: FloatConstantExpressionValue): void;
  visitIntegerConstantExpression(expression: IntegerConstantExpressionValue): void;
  visitInstanceOfExpression(expression: InstanceOfExpressionValue): void;
  visitLambdaFormalParametersExpression(
    expression: LambdaFormalParametersExpressionValue,
  ): void;
  visitLambdaIdentifiersExpression(
    expression: LambdaIdentifiersExpressionValue,
  ): void;
  visitLengthExpression(expression: LengthExpressionValue): void;
  visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpressionValue,
  ): void;
  visitLongConstantExpression(expression: LongConstantExpressionValue): void;
  visitMethodInvocationExpression(
    expression: MethodInvocationExpressionValue,
  ): void;
  visitMethodReferenceExpression(expression: MethodReferenceExpressionValue): void;
  visitNewArray(expression: NewArrayValue): void;
  visitNewExpression(expression: NewExpressionValue): void;
  visitNewInitializedArray(expression: NewInitializedArrayValue): void;
  visitNoExpression(expression: NoExpressionValue): void;
  visitNullExpression(expression: NullExpressionValue): void;
  visitObjectTypeReferenceExpression(
    expression: ObjectTypeReferenceExpressionValue,
  ): void;
  visitParenthesesExpression(expression: ParenthesesExpressionValue): void;
  visitPostOperatorExpression(expression: PostOperatorExpressionValue): void;
  visitPreOperatorExpression(expression: PreOperatorExpressionValue): void;
  visitStringConstantExpression(expression: StringConstantExpressionValue): void;
  visitSuperConstructorInvocationExpression(
    expression: SuperConstructorInvocationExpressionValue,
  ): void;
  visitSuperExpression(expression: SuperExpressionValue): void;
  visitTernaryOperatorExpression(expression: TernaryOperatorExpressionValue): void;
  visitThisExpression(expression: ThisExpressionValue): void;
  visitTypeReferenceDotClassExpression(
    expression: TypeReferenceDotClassExpressionValue,
  ): void;
}
