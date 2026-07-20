import type { Base } from "../../src/org/jd/core/v1/util/Base.ts";
import type { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import type { TypeArgumentVisitable } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgumentVisitable.ts";
import type { TypeArgumentVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgumentVisitor.ts";
import type { TypeParameterVisitable } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameterVisitable.ts";
import type { TypeParameterVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameterVisitor.ts";
import type { TypeVisitable } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeVisitable.ts";
import type { TypeVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeVisitor.ts";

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

type PrimitiveTypeValue = Type & { readonly kind: "primitive" };
type ObjectTypeValue = Type & { readonly kind: "object" };
type InnerObjectTypeValue = Type & { readonly kind: "inner-object" };
type TypesValue = BaseType & { readonly kind: "types" };
type GenericTypeValue = Type & { readonly kind: "generic" };

type ConcreteTypeVisitor = TypeVisitor<
  PrimitiveTypeValue,
  ObjectTypeValue,
  InnerObjectTypeValue,
  TypesValue,
  GenericTypeValue
>;

type TypeVisitorHasExactMethods = Expect<
  Equal<
    keyof ConcreteTypeVisitor,
    | "visitPrimitiveType"
    | "visitObjectType"
    | "visitInnerObjectType"
    | "visitTypes"
    | "visitGenericType"
  >
>;
type TypeVisitorPrimitiveParameter = Expect<
  Equal<
    Parameter<ConcreteTypeVisitor["visitPrimitiveType"]>,
    PrimitiveTypeValue
  >
>;
type TypeVisitorObjectParameter = Expect<
  Equal<Parameter<ConcreteTypeVisitor["visitObjectType"]>, ObjectTypeValue>
>;
type TypeVisitorInnerObjectParameter = Expect<
  Equal<
    Parameter<ConcreteTypeVisitor["visitInnerObjectType"]>,
    InnerObjectTypeValue
  >
>;
type TypeVisitorTypesParameter = Expect<
  Equal<Parameter<ConcreteTypeVisitor["visitTypes"]>, TypesValue>
>;
type TypeVisitorGenericParameter = Expect<
  Equal<Parameter<ConcreteTypeVisitor["visitGenericType"]>, GenericTypeValue>
>;

const completeTypeVisitor: ConcreteTypeVisitor = {
  visitPrimitiveType() {},
  visitObjectType() {},
  visitInnerObjectType() {},
  visitTypes() {},
  visitGenericType() {},
};

// @ts-expect-error Every Java TypeVisitor overload must remain mandatory.
const incompleteTypeVisitor: ConcreteTypeVisitor = {
  visitPrimitiveType() {},
  visitObjectType() {},
  visitInnerObjectType() {},
  visitTypes() {},
};

type TypeArgumentsValue = BaseTypeArgument & {
  readonly kind: "type-arguments";
};
type DiamondTypeArgumentValue = BaseTypeArgument & {
  readonly kind: "diamond";
};
type WildcardExtendsTypeArgumentValue = BaseTypeArgument & {
  readonly kind: "wildcard-extends";
};
type WildcardSuperTypeArgumentValue = BaseTypeArgument & {
  readonly kind: "wildcard-super";
};
type WildcardTypeArgumentValue = BaseTypeArgument & {
  readonly kind: "wildcard";
};

type ConcreteTypeArgumentVisitor = TypeArgumentVisitor<
  TypeArgumentsValue,
  DiamondTypeArgumentValue,
  WildcardExtendsTypeArgumentValue,
  WildcardSuperTypeArgumentValue,
  WildcardTypeArgumentValue,
  PrimitiveTypeValue,
  ObjectTypeValue,
  InnerObjectTypeValue,
  GenericTypeValue
>;

type TypeArgumentVisitorHasExactMethods = Expect<
  Equal<
    keyof ConcreteTypeArgumentVisitor,
    | "visitTypeArguments"
    | "visitDiamondTypeArgument"
    | "visitWildcardExtendsTypeArgument"
    | "visitWildcardSuperTypeArgument"
    | "visitWildcardTypeArgument"
    | "visitPrimitiveType"
    | "visitObjectType"
    | "visitInnerObjectType"
    | "visitGenericType"
  >
>;
type TypeArgumentVisitorTypeArgumentsParameter = Expect<
  Equal<
    Parameter<ConcreteTypeArgumentVisitor["visitTypeArguments"]>,
    TypeArgumentsValue
  >
>;
type TypeArgumentVisitorDiamondParameter = Expect<
  Equal<
    Parameter<ConcreteTypeArgumentVisitor["visitDiamondTypeArgument"]>,
    DiamondTypeArgumentValue
  >
>;
type TypeArgumentVisitorExtendsParameter = Expect<
  Equal<
    Parameter<ConcreteTypeArgumentVisitor["visitWildcardExtendsTypeArgument"]>,
    WildcardExtendsTypeArgumentValue
  >
>;
type TypeArgumentVisitorSuperParameter = Expect<
  Equal<
    Parameter<ConcreteTypeArgumentVisitor["visitWildcardSuperTypeArgument"]>,
    WildcardSuperTypeArgumentValue
  >
>;
type TypeArgumentVisitorWildcardParameter = Expect<
  Equal<
    Parameter<ConcreteTypeArgumentVisitor["visitWildcardTypeArgument"]>,
    WildcardTypeArgumentValue
  >
>;
type TypeArgumentVisitorPrimitiveParameter = Expect<
  Equal<
    Parameter<ConcreteTypeArgumentVisitor["visitPrimitiveType"]>,
    PrimitiveTypeValue
  >
>;
type TypeArgumentVisitorObjectParameter = Expect<
  Equal<
    Parameter<ConcreteTypeArgumentVisitor["visitObjectType"]>,
    ObjectTypeValue
  >
>;
type TypeArgumentVisitorInnerObjectParameter = Expect<
  Equal<
    Parameter<ConcreteTypeArgumentVisitor["visitInnerObjectType"]>,
    InnerObjectTypeValue
  >
>;
type TypeArgumentVisitorGenericParameter = Expect<
  Equal<
    Parameter<ConcreteTypeArgumentVisitor["visitGenericType"]>,
    GenericTypeValue
  >
>;

const completeTypeArgumentVisitor: ConcreteTypeArgumentVisitor = {
  visitTypeArguments() {},
  visitDiamondTypeArgument() {},
  visitWildcardExtendsTypeArgument() {},
  visitWildcardSuperTypeArgument() {},
  visitWildcardTypeArgument() {},
  visitPrimitiveType() {},
  visitObjectType() {},
  visitInnerObjectType() {},
  visitGenericType() {},
};

// @ts-expect-error Every Java TypeArgumentVisitor overload must remain mandatory.
const incompleteTypeArgumentVisitor: ConcreteTypeArgumentVisitor = {
  visitTypeArguments() {},
  visitDiamondTypeArgument() {},
  visitWildcardExtendsTypeArgument() {},
  visitWildcardSuperTypeArgument() {},
  visitWildcardTypeArgument() {},
  visitPrimitiveType() {},
  visitObjectType() {},
  visitInnerObjectType() {},
};

type TypeParameterValue = BaseTypeParameter<unknown> & {
  readonly kind: "parameter";
};
type TypeParameterWithBoundsValue = BaseTypeParameter<unknown> & {
  readonly kind: "parameter-with-bounds";
};
type TypeParametersValue = BaseTypeParameter<unknown> & {
  readonly kind: "parameters";
};
type ConcreteTypeParameterVisitor = TypeParameterVisitor<
  TypeParameterValue,
  TypeParameterWithBoundsValue,
  TypeParametersValue
>;

type TypeParameterVisitorHasExactMethods = Expect<
  Equal<
    keyof ConcreteTypeParameterVisitor,
    | "visitTypeParameter"
    | "visitTypeParameterWithTypeBounds"
    | "visitTypeParameters"
  >
>;
type TypeParameterVisitorParameter = Expect<
  Equal<
    Parameter<ConcreteTypeParameterVisitor["visitTypeParameter"]>,
    TypeParameterValue
  >
>;
type TypeParameterVisitorBoundsParameter = Expect<
  Equal<
    Parameter<ConcreteTypeParameterVisitor["visitTypeParameterWithTypeBounds"]>,
    TypeParameterWithBoundsValue
  >
>;
type TypeParameterVisitorParametersParameter = Expect<
  Equal<
    Parameter<ConcreteTypeParameterVisitor["visitTypeParameters"]>,
    TypeParametersValue
  >
>;

const completeTypeParameterVisitor: ConcreteTypeParameterVisitor = {
  visitTypeParameter() {},
  visitTypeParameterWithTypeBounds() {},
  visitTypeParameters() {},
};

// @ts-expect-error Every Java TypeParameterVisitor overload must remain mandatory.
const incompleteTypeParameterVisitor: ConcreteTypeParameterVisitor = {
  visitTypeParameter() {},
  visitTypeParameterWithTypeBounds() {},
};

type BaseTypeHasInheritedBaseProtocol = Expect<Extends<BaseType, Base<Type>>>;
type BaseTypeDefaultMembers = Expect<
  Equal<
    Exclude<keyof BaseType, keyof Base<Type> | keyof TypeVisitable>,
    | "isGenericType"
    | "isInnerObjectType"
    | "isObjectType"
    | "isPrimitiveType"
    | "isTypes"
    | "getOuterType"
    | "getInternalName"
  >
>;
type BaseTypeOuterType = Expect<
  Equal<ReturnType<BaseType<ObjectTypeValue>["getOuterType"]>, ObjectTypeValue>
>;
type BaseTypeInternalName = Expect<
  Equal<ReturnType<BaseType["getInternalName"]>, string>
>;

type BaseTypeIsGenericType = Expect<
  Equal<BaseType["isGenericType"], () => boolean>
>;
type BaseTypeIsInnerObjectType = Expect<
  Equal<BaseType["isInnerObjectType"], () => boolean>
>;
type BaseTypeIsObjectType = Expect<
  Equal<BaseType["isObjectType"], () => boolean>
>;
type BaseTypeIsPrimitiveType = Expect<
  Equal<BaseType["isPrimitiveType"], () => boolean>
>;
type BaseTypeIsTypes = Expect<Equal<BaseType["isTypes"], () => boolean>>;

type BaseTypeArgumentDefaultMembers = Expect<
  Equal<
    Exclude<keyof BaseTypeArgument, keyof TypeArgumentVisitable>,
    | "isTypeArgumentAssignableFrom"
    | "isTypeArgumentList"
    | "getTypeArgumentFirst"
    | "getTypeArgumentList"
    | "typeArgumentSize"
    | "isGenericTypeArgument"
    | "isInnerObjectTypeArgument"
    | "isObjectTypeArgument"
    | "isPrimitiveTypeArgument"
    | "isWildcardExtendsTypeArgument"
    | "isWildcardSuperTypeArgument"
    | "isWildcardTypeArgument"
    | "getType"
  >
>;
type BaseTypeArgumentAssignableParameters = Expect<
  Equal<
    Parameters<BaseTypeArgument["isTypeArgumentAssignableFrom"]>,
    [Map<string, BaseType>, BaseTypeArgument]
  >
>;
type BaseTypeArgumentFirst = Expect<
  Equal<ReturnType<BaseTypeArgument["getTypeArgumentFirst"]>, TypeArgument>
>;
type BaseTypeArgumentList = Expect<
  Equal<
    ReturnType<BaseTypeArgument["getTypeArgumentList"]>,
    DefaultList<TypeArgument>
  >
>;
type BaseTypeArgumentType = Expect<
  Equal<ReturnType<BaseTypeArgument["getType"]>, Type>
>;

type BaseTypeArgumentIsAssignable = Expect<
  Equal<
    ReturnType<BaseTypeArgument["isTypeArgumentAssignableFrom"]>,
    boolean
  >
>;
type BaseTypeArgumentIsList = Expect<
  Equal<BaseTypeArgument["isTypeArgumentList"], () => boolean>
>;
type BaseTypeArgumentSize = Expect<
  Equal<BaseTypeArgument["typeArgumentSize"], () => number>
>;
type BaseTypeArgumentIsGeneric = Expect<
  Equal<BaseTypeArgument["isGenericTypeArgument"], () => boolean>
>;
type BaseTypeArgumentIsInnerObject = Expect<
  Equal<BaseTypeArgument["isInnerObjectTypeArgument"], () => boolean>
>;
type BaseTypeArgumentIsObject = Expect<
  Equal<BaseTypeArgument["isObjectTypeArgument"], () => boolean>
>;
type BaseTypeArgumentIsPrimitive = Expect<
  Equal<BaseTypeArgument["isPrimitiveTypeArgument"], () => boolean>
>;
type BaseTypeArgumentIsWildcardExtends = Expect<
  Equal<BaseTypeArgument["isWildcardExtendsTypeArgument"], () => boolean>
>;
type BaseTypeArgumentIsWildcardSuper = Expect<
  Equal<BaseTypeArgument["isWildcardSuperTypeArgument"], () => boolean>
>;
type BaseTypeArgumentIsWildcard = Expect<
  Equal<BaseTypeArgument["isWildcardTypeArgument"], () => boolean>
>;

type TypeHasExactOwnMembers = Expect<
  Equal<
    Exclude<keyof Type, keyof BaseType | keyof TypeArgument>,
    "getName" | "getDescriptor" | "getDimension" | "createType"
  >
>;
type TypeCreateType = Expect<
  Equal<Type["createType"], (dimension: number) => Type>
>;

type TypeName = Expect<Equal<Type["getName"], () => string>>;
type TypeDescriptor = Expect<Equal<Type["getDescriptor"], () => string>>;
type TypeDimension = Expect<Equal<Type["getDimension"], () => number>>;
type TypeIsBothProtocols = Expect<Extends<Type, BaseType & TypeArgument>>;
type TypeArgumentIsBaseProtocol = Expect<Extends<TypeArgument, BaseTypeArgument>>;
type BaseTypeParameterHasInheritedBaseProtocol = Expect<
  Extends<BaseTypeParameter<TypeParameterValue>, Base<TypeParameterValue>>
>;

type TypeVisitableAccept = Expect<
  Equal<TypeVisitable["acceptTypeVisitor"], (visitor: TypeVisitor) => void>
>;
type TypeArgumentVisitableAccept = Expect<
  Equal<
    TypeArgumentVisitable["acceptTypeArgumentVisitor"],
    (visitor: TypeArgumentVisitor) => void
  >
>;
type TypeParameterVisitableAccept = Expect<
  Equal<
    TypeParameterVisitable["accept"],
    (visitor: TypeParameterVisitor) => void
  >
>;

void completeTypeVisitor;
void incompleteTypeVisitor;
void completeTypeArgumentVisitor;
void incompleteTypeArgumentVisitor;
void completeTypeParameterVisitor;
void incompleteTypeParameterVisitor;
void (0 as unknown as TypeVisitorHasExactMethods);
void (0 as unknown as TypeVisitorPrimitiveParameter);
void (0 as unknown as TypeVisitorObjectParameter);
void (0 as unknown as TypeVisitorInnerObjectParameter);
void (0 as unknown as TypeVisitorTypesParameter);
void (0 as unknown as TypeVisitorGenericParameter);
void (0 as unknown as TypeArgumentVisitorHasExactMethods);
void (0 as unknown as TypeArgumentVisitorTypeArgumentsParameter);
void (0 as unknown as TypeArgumentVisitorDiamondParameter);
void (0 as unknown as TypeArgumentVisitorExtendsParameter);
void (0 as unknown as TypeArgumentVisitorSuperParameter);
void (0 as unknown as TypeArgumentVisitorWildcardParameter);
void (0 as unknown as TypeArgumentVisitorPrimitiveParameter);
void (0 as unknown as TypeArgumentVisitorObjectParameter);
void (0 as unknown as TypeArgumentVisitorInnerObjectParameter);
void (0 as unknown as TypeArgumentVisitorGenericParameter);
void (0 as unknown as TypeParameterVisitorHasExactMethods);
void (0 as unknown as TypeParameterVisitorParameter);
void (0 as unknown as TypeParameterVisitorBoundsParameter);
void (0 as unknown as TypeParameterVisitorParametersParameter);
void (0 as unknown as BaseTypeHasInheritedBaseProtocol);
void (0 as unknown as BaseTypeDefaultMembers);
void (0 as unknown as BaseTypeOuterType);
void (0 as unknown as BaseTypeInternalName);
void (0 as unknown as BaseTypeIsGenericType);
void (0 as unknown as BaseTypeIsInnerObjectType);
void (0 as unknown as BaseTypeIsObjectType);
void (0 as unknown as BaseTypeIsPrimitiveType);
void (0 as unknown as BaseTypeIsTypes);
void (0 as unknown as BaseTypeArgumentDefaultMembers);
void (0 as unknown as BaseTypeArgumentAssignableParameters);
void (0 as unknown as BaseTypeArgumentFirst);
void (0 as unknown as BaseTypeArgumentList);
void (0 as unknown as BaseTypeArgumentType);
void (0 as unknown as BaseTypeArgumentIsAssignable);
void (0 as unknown as BaseTypeArgumentIsList);
void (0 as unknown as BaseTypeArgumentSize);
void (0 as unknown as BaseTypeArgumentIsGeneric);
void (0 as unknown as BaseTypeArgumentIsInnerObject);
void (0 as unknown as BaseTypeArgumentIsObject);
void (0 as unknown as BaseTypeArgumentIsPrimitive);
void (0 as unknown as BaseTypeArgumentIsWildcardExtends);
void (0 as unknown as BaseTypeArgumentIsWildcardSuper);
void (0 as unknown as BaseTypeArgumentIsWildcard);
void (0 as unknown as TypeHasExactOwnMembers);
void (0 as unknown as TypeCreateType);
void (0 as unknown as TypeName);
void (0 as unknown as TypeDescriptor);
void (0 as unknown as TypeDimension);
void (0 as unknown as TypeIsBothProtocols);
void (0 as unknown as TypeArgumentIsBaseProtocol);
void (0 as unknown as BaseTypeParameterHasInheritedBaseProtocol);
void (0 as unknown as TypeVisitableAccept);
void (0 as unknown as TypeArgumentVisitableAccept);
void (0 as unknown as TypeParameterVisitableAccept);
