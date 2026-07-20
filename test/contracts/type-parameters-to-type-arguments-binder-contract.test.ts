import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import type { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import type { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { ClassFileConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import type { ClassFileMethodInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import type { ClassFileNewExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileNewExpression.ts";
import type { ClassFileSuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import type { AbstractTypeParametersToTypeArgumentsBinder } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/AbstractTypeParametersToTypeArgumentsBinder.ts";
import { Java5TypeParametersToTypeArgumentsBinder } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/Java5TypeParametersToTypeArgumentsBinder.ts";
import { JavaTypeParametersToTypeArgumentsBinder } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/JavaTypeParametersToTypeArgumentsBinder.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";
import type { MethodTypes } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;
type Expect<Value extends true> = Value;

type ExpectedSurface = {
  newConstructorInvocationExpression(
    lineNumber: number,
    objectType: ObjectType,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileConstructorInvocationExpression;
  newSuperConstructorInvocationExpression(
    lineNumber: number,
    objectType: ObjectType,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileSuperConstructorInvocationExpression;
  newMethodInvocationExpression(
    lineNumber: number,
    expression: Expression,
    objectType: ObjectType,
    name: string,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileMethodInvocationExpression;
  newFieldReferenceExpression(
    lineNumber: number,
    type: Type,
    expression: Expression,
    objectType: ObjectType,
    name: string,
    descriptor: string,
  ): FieldReferenceExpression;
  bindParameterTypesWithArgumentTypes(type: Type, expression: Expression): void;
  updateNewExpression(
    newExpression: ClassFileNewExpression,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): void;
};

type AbstractSurfaceIsExact = Expect<
  Equal<AbstractTypeParametersToTypeArgumentsBinder, ExpectedSurface>
>;
type ConcreteSurfaceIsExact = Expect<
  Equal<JavaTypeParametersToTypeArgumentsBinder, ExpectedSurface>
>;
type ConcreteExtendsAbstract = Expect<
  JavaTypeParametersToTypeArgumentsBinder extends AbstractTypeParametersToTypeArgumentsBinder
    ? true
    : false
>;
type Java5ConcreteProvidesFactorySurface = Expect<
  Java5TypeParametersToTypeArgumentsBinder extends ExpectedSurface ? true : false
>;
type Java5ConcreteExtendsAbstract = Expect<
  Java5TypeParametersToTypeArgumentsBinder extends AbstractTypeParametersToTypeArgumentsBinder
    ? true
    : false
>;
type Java5ConcreteImplementsExpressionVisitor = Expect<
  Java5TypeParametersToTypeArgumentsBinder extends ExpressionVisitor ? true : false
>;

const binder: ExpectedSurface = new JavaTypeParametersToTypeArgumentsBinder();
const java5Binder: ExpectedSurface = new Java5TypeParametersToTypeArgumentsBinder(
  new TypeMaker(new MemoryLoader()),
  "pkg/Owner",
  {
    getFlags: () => 0,
    getBindings: () => new Map(),
    getTypeBounds: () => new Map(),
  } as never,
);
void binder;
void java5Binder;

export type BinderContractAssertions =
  | AbstractSurfaceIsExact
  | ConcreteSurfaceIsExact
  | ConcreteExtendsAbstract
  | Java5ConcreteProvidesFactorySurface
  | Java5ConcreteExtendsAbstract
  | Java5ConcreteImplementsExpressionVisitor;
