/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseType } from "./BaseType.ts";
import type { BaseTypeArgument } from "./BaseTypeArgument.ts";
import { ObjectType } from "./ObjectType.ts";
import type { Type } from "./Type.ts";
import type { TypeArgument } from "./TypeArgument.ts";
import type { TypeArgumentVisitor } from "./TypeArgumentVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class DiamondTypeArgument implements TypeArgument {
  public static readonly DIAMOND = new DiamondTypeArgument();

  protected constructor() {}

  public acceptTypeArgumentVisitor(visitor: TypeArgumentVisitor): void {
    visitor.visitDiamondTypeArgument(this);
  }

  public isTypeArgumentAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    _typeArgument: BaseTypeArgument,
  ): boolean {
    return true;
  }

  public isTypeArgumentList(): boolean {
    return false;
  }

  public getTypeArgumentFirst(): TypeArgument {
    return this;
  }

  public getTypeArgumentList(): DefaultList<TypeArgument> {
    throw javaError("ClassCastException");
  }

  public typeArgumentSize(): number {
    return 1;
  }

  public isGenericTypeArgument(): boolean {
    return false;
  }

  public isInnerObjectTypeArgument(): boolean {
    return false;
  }

  public isObjectTypeArgument(): boolean {
    return false;
  }

  public isPrimitiveTypeArgument(): boolean {
    return false;
  }

  public isWildcardExtendsTypeArgument(): boolean {
    return false;
  }

  public isWildcardSuperTypeArgument(): boolean {
    return false;
  }

  public isWildcardTypeArgument(): boolean {
    return false;
  }

  public getType(): Type {
    return ObjectType.TYPE_UNDEFINED_OBJECT;
  }
}
