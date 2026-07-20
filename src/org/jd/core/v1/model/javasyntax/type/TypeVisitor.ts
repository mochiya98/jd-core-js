/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "./BaseType.ts";
import type { Type } from "./Type.ts";

export interface TypeVisitor<
  PrimitiveTypeValue extends Type = Type,
  ObjectTypeValue extends Type = Type,
  InnerObjectTypeValue extends Type = Type,
  TypesValue extends BaseType = BaseType,
  GenericTypeValue extends Type = Type,
> {
  visitPrimitiveType(type: PrimitiveTypeValue): void;
  visitObjectType(type: ObjectTypeValue): void;
  visitInnerObjectType(type: InnerObjectTypeValue): void;
  visitTypes(types: TypesValue): void;
  visitGenericType(type: GenericTypeValue): void;
}
