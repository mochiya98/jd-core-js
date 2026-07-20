/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseTypeArgument } from "./BaseTypeArgument.ts";
import type { Type } from "./Type.ts";

export interface TypeArgumentVisitor<
  TypeArgumentsValue extends BaseTypeArgument = BaseTypeArgument,
  DiamondTypeArgumentValue extends BaseTypeArgument = BaseTypeArgument,
  WildcardExtendsTypeArgumentValue extends BaseTypeArgument = BaseTypeArgument,
  WildcardSuperTypeArgumentValue extends BaseTypeArgument = BaseTypeArgument,
  WildcardTypeArgumentValue extends BaseTypeArgument = BaseTypeArgument,
  PrimitiveTypeValue extends Type = Type,
  ObjectTypeValue extends Type = Type,
  InnerObjectTypeValue extends Type = Type,
  GenericTypeValue extends Type = Type,
> {
  visitTypeArguments(typeArguments: TypeArgumentsValue): void;
  visitDiamondTypeArgument(argument: DiamondTypeArgumentValue): void;
  visitWildcardExtendsTypeArgument(
    argument: WildcardExtendsTypeArgumentValue,
  ): void;
  visitWildcardSuperTypeArgument(argument: WildcardSuperTypeArgumentValue): void;
  visitWildcardTypeArgument(argument: WildcardTypeArgumentValue): void;
  visitPrimitiveType(type: PrimitiveTypeValue): void;
  visitObjectType(type: ObjectTypeValue): void;
  visitInnerObjectType(type: InnerObjectTypeValue): void;
  visitGenericType(type: GenericTypeValue): void;
}
