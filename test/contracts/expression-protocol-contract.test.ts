import assert from "node:assert/strict";
import test from "node:test";

import { UNKNOWN_LINE_NUMBER as PRINTER_UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import type { Base } from "../../src/org/jd/core/v1/util/Base.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import {
  UNKNOWN_LINE_NUMBER,
  type Expression,
} from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import type { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;
type Extends<Left, Right> = Left extends Right ? true : false;
type Parameter<Method> = Method extends (value: infer Value) => void
  ? Value
  : never;

type Marker<Name extends string> = Expression & { readonly kind: Name };
type ListMarker = BaseExpression & { readonly kind: "expressions" };

type ArrayExpressionValue = Marker<"array">;
type BinaryOperatorExpressionValue = Marker<"binary">;
type BooleanExpressionValue = Marker<"boolean">;
type CastExpressionValue = Marker<"cast">;
type CommentExpressionValue = Marker<"comment">;
type ConstructorInvocationExpressionValue = Marker<"constructor-invocation">;
type ConstructorReferenceExpressionValue = Marker<"constructor-reference">;
type DoubleConstantExpressionValue = Marker<"double">;
type EnumConstantReferenceExpressionValue = Marker<"enum-reference">;
type FieldReferenceExpressionValue = Marker<"field-reference">;
type FloatConstantExpressionValue = Marker<"float">;
type IntegerConstantExpressionValue = Marker<"integer">;
type InstanceOfExpressionValue = Marker<"instanceof">;
type LambdaFormalParametersExpressionValue = Marker<"lambda-formals">;
type LambdaIdentifiersExpressionValue = Marker<"lambda-identifiers">;
type LengthExpressionValue = Marker<"length">;
type LocalVariableReferenceExpressionValue = Marker<"local-reference">;
type LongConstantExpressionValue = Marker<"long">;
type MethodInvocationExpressionValue = Marker<"method-invocation">;
type MethodReferenceExpressionValue = Marker<"method-reference">;
type NewArrayValue = Marker<"new-array">;
type NewExpressionValue = Marker<"new">;
type NewInitializedArrayValue = Marker<"new-initialized-array">;
type NoExpressionValue = Marker<"none">;
type NullExpressionValue = Marker<"null">;
type ObjectTypeReferenceExpressionValue = Marker<"object-type-reference">;
type ParenthesesExpressionValue = Marker<"parentheses">;
type PostOperatorExpressionValue = Marker<"post">;
type PreOperatorExpressionValue = Marker<"pre">;
type StringConstantExpressionValue = Marker<"string">;
type SuperConstructorInvocationExpressionValue = Marker<"super-constructor">;
type SuperExpressionValue = Marker<"super">;
type TernaryOperatorExpressionValue = Marker<"ternary">;
type ThisExpressionValue = Marker<"this">;
type TypeReferenceDotClassExpressionValue = Marker<"dot-class">;

type ConcreteExpressionVisitor = ExpressionVisitor<
  ArrayExpressionValue,
  BinaryOperatorExpressionValue,
  BooleanExpressionValue,
  CastExpressionValue,
  CommentExpressionValue,
  ConstructorInvocationExpressionValue,
  ConstructorReferenceExpressionValue,
  DoubleConstantExpressionValue,
  EnumConstantReferenceExpressionValue,
  ListMarker,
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
>;

type ExpressionVisitorHasExactMethods = Expect<
  Equal<
    keyof ConcreteExpressionVisitor,
    | "visitArrayExpression"
    | "visitBinaryOperatorExpression"
    | "visitBooleanExpression"
    | "visitCastExpression"
    | "visitCommentExpression"
    | "visitConstructorInvocationExpression"
    | "visitConstructorReferenceExpression"
    | "visitDoubleConstantExpression"
    | "visitEnumConstantReferenceExpression"
    | "visitExpressions"
    | "visitFieldReferenceExpression"
    | "visitFloatConstantExpression"
    | "visitIntegerConstantExpression"
    | "visitInstanceOfExpression"
    | "visitLambdaFormalParametersExpression"
    | "visitLambdaIdentifiersExpression"
    | "visitLengthExpression"
    | "visitLocalVariableReferenceExpression"
    | "visitLongConstantExpression"
    | "visitMethodInvocationExpression"
    | "visitMethodReferenceExpression"
    | "visitNewArray"
    | "visitNewExpression"
    | "visitNewInitializedArray"
    | "visitNoExpression"
    | "visitNullExpression"
    | "visitObjectTypeReferenceExpression"
    | "visitParenthesesExpression"
    | "visitPostOperatorExpression"
    | "visitPreOperatorExpression"
    | "visitStringConstantExpression"
    | "visitSuperConstructorInvocationExpression"
    | "visitSuperExpression"
    | "visitTernaryOperatorExpression"
    | "visitThisExpression"
    | "visitTypeReferenceDotClassExpression"
  >
>;

type VisitorParameters = [
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitArrayExpression"]>, ArrayExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitBinaryOperatorExpression"]>, BinaryOperatorExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitBooleanExpression"]>, BooleanExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitCastExpression"]>, CastExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitCommentExpression"]>, CommentExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitConstructorInvocationExpression"]>, ConstructorInvocationExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitConstructorReferenceExpression"]>, ConstructorReferenceExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitDoubleConstantExpression"]>, DoubleConstantExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitEnumConstantReferenceExpression"]>, EnumConstantReferenceExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitExpressions"]>, ListMarker>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitFieldReferenceExpression"]>, FieldReferenceExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitFloatConstantExpression"]>, FloatConstantExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitIntegerConstantExpression"]>, IntegerConstantExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitInstanceOfExpression"]>, InstanceOfExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitLambdaFormalParametersExpression"]>, LambdaFormalParametersExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitLambdaIdentifiersExpression"]>, LambdaIdentifiersExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitLengthExpression"]>, LengthExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitLocalVariableReferenceExpression"]>, LocalVariableReferenceExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitLongConstantExpression"]>, LongConstantExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitMethodInvocationExpression"]>, MethodInvocationExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitMethodReferenceExpression"]>, MethodReferenceExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitNewArray"]>, NewArrayValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitNewExpression"]>, NewExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitNewInitializedArray"]>, NewInitializedArrayValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitNoExpression"]>, NoExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitNullExpression"]>, NullExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitObjectTypeReferenceExpression"]>, ObjectTypeReferenceExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitParenthesesExpression"]>, ParenthesesExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitPostOperatorExpression"]>, PostOperatorExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitPreOperatorExpression"]>, PreOperatorExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitStringConstantExpression"]>, StringConstantExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitSuperConstructorInvocationExpression"]>, SuperConstructorInvocationExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitSuperExpression"]>, SuperExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitTernaryOperatorExpression"]>, TernaryOperatorExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitThisExpression"]>, ThisExpressionValue>>,
  Expect<Equal<Parameter<ConcreteExpressionVisitor["visitTypeReferenceDotClassExpression"]>, TypeReferenceDotClassExpressionValue>>,
];

const completeVisitor: ConcreteExpressionVisitor = {
  visitArrayExpression() {},
  visitBinaryOperatorExpression() {},
  visitBooleanExpression() {},
  visitCastExpression() {},
  visitCommentExpression() {},
  visitConstructorInvocationExpression() {},
  visitConstructorReferenceExpression() {},
  visitDoubleConstantExpression() {},
  visitEnumConstantReferenceExpression() {},
  visitExpressions() {},
  visitFieldReferenceExpression() {},
  visitFloatConstantExpression() {},
  visitIntegerConstantExpression() {},
  visitInstanceOfExpression() {},
  visitLambdaFormalParametersExpression() {},
  visitLambdaIdentifiersExpression() {},
  visitLengthExpression() {},
  visitLocalVariableReferenceExpression() {},
  visitLongConstantExpression() {},
  visitMethodInvocationExpression() {},
  visitMethodReferenceExpression() {},
  visitNewArray() {},
  visitNewExpression() {},
  visitNewInitializedArray() {},
  visitNoExpression() {},
  visitNullExpression() {},
  visitObjectTypeReferenceExpression() {},
  visitParenthesesExpression() {},
  visitPostOperatorExpression() {},
  visitPreOperatorExpression() {},
  visitStringConstantExpression() {},
  visitSuperConstructorInvocationExpression() {},
  visitSuperExpression() {},
  visitTernaryOperatorExpression() {},
  visitThisExpression() {},
  visitTypeReferenceDotClassExpression() {},
};

const {
  visitTypeReferenceDotClassExpression: omittedVisitTypeReferenceDotClassExpression,
  ...visitorWithoutTypeReferenceDotClassExpression
} = completeVisitor;
// @ts-expect-error Every Java ExpressionVisitor overload must remain mandatory.
const incompleteVisitor: ConcreteExpressionVisitor =
  visitorWithoutTypeReferenceDotClassExpression;

type ExpressionProtocol = [
  Expect<Extends<Expression, BaseExpression>>,
  Expect<Extends<BaseExpression, Base<Expression>>>,
  Expect<Equal<Expression["getLineNumber"], () => number>>,
  Expect<Equal<Expression["getType"], () => Type>>,
  Expect<Equal<Expression["getPriority"], () => number>>,
  Expect<Equal<BaseExpression["accept"], (visitor: ExpressionVisitor) => void>>,
  Expect<Equal<BaseExpression["isArrayExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isBinaryOperatorExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isBooleanExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isCastExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isConstructorInvocationExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isDoubleConstantExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isFieldReferenceExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isFloatConstantExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isIntegerConstantExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isLengthExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isLocalVariableReferenceExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isLongConstantExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isMethodInvocationExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isNewArray"], () => boolean>>,
  Expect<Equal<BaseExpression["isNewExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isNewInitializedArray"], () => boolean>>,
  Expect<Equal<BaseExpression["isNullExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isObjectTypeReferenceExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isPostOperatorExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isPreOperatorExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isStringConstantExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isSuperConstructorInvocationExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isSuperExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isTernaryOperatorExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["isThisExpression"], () => boolean>>,
  Expect<Equal<BaseExpression["getDimensionExpressionList"], () => BaseExpression>>,
  Expect<Equal<BaseExpression["getParameters"], () => BaseExpression>>,
  Expect<Equal<BaseExpression["getCondition"], () => Expression>>,
  Expect<Equal<BaseExpression["getExpression"], () => Expression>>,
  Expect<Equal<BaseExpression["getTrueExpression"], () => Expression>>,
  Expect<Equal<BaseExpression["getFalseExpression"], () => Expression>>,
  Expect<Equal<BaseExpression["getIndex"], () => Expression>>,
  Expect<Equal<BaseExpression["getLeftExpression"], () => Expression>>,
  Expect<Equal<BaseExpression["getRightExpression"], () => Expression>>,
  Expect<Equal<BaseExpression["getDescriptor"], () => string>>,
  Expect<Equal<BaseExpression["getDoubleValue"], () => number>>,
  Expect<Equal<BaseExpression["getFloatValue"], () => number>>,
  Expect<Equal<BaseExpression["getIntegerValue"], () => number>>,
  Expect<Equal<BaseExpression["getInternalTypeName"], () => string>>,
  Expect<Equal<BaseExpression["getLongValue"], () => bigint>>,
  Expect<Equal<BaseExpression["getName"], () => string>>,
  Expect<Equal<BaseExpression["getObjectType"], () => ObjectType>>,
  Expect<Equal<BaseExpression["getOperator"], () => string>>,
  Expect<Equal<BaseExpression["getStringValue"], () => string>>,
];

void omittedVisitTypeReferenceDotClassExpression;
void incompleteVisitor;
void (null as unknown as ExpressionVisitorHasExactMethods);
void (null as unknown as VisitorParameters);
void (null as unknown as ExpressionProtocol);

test("Expression line-number sentinel aliases Printer.UNKNOWN_LINE_NUMBER", () => {
  assert.equal(UNKNOWN_LINE_NUMBER, PRINTER_UNKNOWN_LINE_NUMBER);
});
