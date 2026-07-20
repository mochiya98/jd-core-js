/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "./BaseType.ts";
import type { Type } from "./Type.ts";
import type { TypeVisitor } from "./TypeVisitor.ts";

export abstract class AbstractNopTypeVisitor<
  PrimitiveTypeValue extends Type = Type,
  ObjectTypeValue extends Type = Type,
  InnerObjectTypeValue extends Type = Type,
  TypesValue extends BaseType = BaseType,
  GenericTypeValue extends Type = Type,
> implements
    TypeVisitor<
      PrimitiveTypeValue,
      ObjectTypeValue,
      InnerObjectTypeValue,
      TypesValue,
      GenericTypeValue
    >
{
  public visitPrimitiveType(_type: PrimitiveTypeValue): void {}

  public visitObjectType(_type: ObjectTypeValue): void {}

  public visitInnerObjectType(_type: InnerObjectTypeValue): void {}

  public visitTypes(_types: TypesValue): void {}

  public visitGenericType(_type: GenericTypeValue): void {}
}
