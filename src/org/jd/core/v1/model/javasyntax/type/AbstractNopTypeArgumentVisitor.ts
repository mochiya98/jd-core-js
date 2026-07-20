/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseTypeArgument } from "./BaseTypeArgument.ts";
import type { Type } from "./Type.ts";
import type { TypeArgumentVisitor } from "./TypeArgumentVisitor.ts";

export abstract class AbstractNopTypeArgumentVisitor<
  TypeArgumentsValue extends BaseTypeArgument = BaseTypeArgument,
  DiamondTypeArgumentValue extends BaseTypeArgument = BaseTypeArgument,
  WildcardExtendsTypeArgumentValue extends BaseTypeArgument = BaseTypeArgument,
  WildcardSuperTypeArgumentValue extends BaseTypeArgument = BaseTypeArgument,
  WildcardTypeArgumentValue extends BaseTypeArgument = BaseTypeArgument,
  PrimitiveTypeValue extends Type = Type,
  ObjectTypeValue extends Type = Type,
  InnerObjectTypeValue extends Type = Type,
  GenericTypeValue extends Type = Type,
> implements
    TypeArgumentVisitor<
      TypeArgumentsValue,
      DiamondTypeArgumentValue,
      WildcardExtendsTypeArgumentValue,
      WildcardSuperTypeArgumentValue,
      WildcardTypeArgumentValue,
      PrimitiveTypeValue,
      ObjectTypeValue,
      InnerObjectTypeValue,
      GenericTypeValue
    >
{
  public visitTypeArguments(_arguments: TypeArgumentsValue): void {}

  public visitDiamondTypeArgument(_argument: DiamondTypeArgumentValue): void {}

  public visitWildcardExtendsTypeArgument(
    _argument: WildcardExtendsTypeArgumentValue,
  ): void {}

  public visitWildcardSuperTypeArgument(
    _argument: WildcardSuperTypeArgumentValue,
  ): void {}

  public visitWildcardTypeArgument(_argument: WildcardTypeArgumentValue): void {}

  public visitPrimitiveType(_type: PrimitiveTypeValue): void {}

  public visitObjectType(_type: ObjectTypeValue): void {}

  public visitInnerObjectType(_type: InnerObjectTypeValue): void {}

  public visitGenericType(_type: GenericTypeValue): void {}
}
