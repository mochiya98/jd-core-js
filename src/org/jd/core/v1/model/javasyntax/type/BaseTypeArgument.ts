/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseType } from "./BaseType.ts";
import type { Type } from "./Type.ts";
import type { TypeArgument } from "./TypeArgument.ts";
import type { TypeArgumentVisitable } from "./TypeArgumentVisitable.ts";

export interface BaseTypeArgument extends TypeArgumentVisitable {
  isTypeArgumentAssignableFrom(
    typeBounds: Map<string, BaseType>,
    typeArgument: BaseTypeArgument,
  ): boolean;
  isTypeArgumentList(): boolean;
  getTypeArgumentFirst(): TypeArgument;
  getTypeArgumentList(): DefaultList<TypeArgument>;
  typeArgumentSize(): number;
  isGenericTypeArgument(): boolean;
  isInnerObjectTypeArgument(): boolean;
  isObjectTypeArgument(): boolean;
  isPrimitiveTypeArgument(): boolean;
  isWildcardExtendsTypeArgument(): boolean;
  isWildcardSuperTypeArgument(): boolean;
  isWildcardTypeArgument(): boolean;
  getType(): Type;
}
