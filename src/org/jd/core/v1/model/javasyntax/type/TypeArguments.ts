/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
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

export class TypeArguments
  extends DefaultList<TypeArgument>
  implements BaseTypeArgument
{
  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<TypeArgument>);
  public constructor(capacityOrCollection?: number | Iterable<TypeArgument>) {
    if (arguments.length === 0) {
      super();
      return;
    }

    if (typeof capacityOrCollection === "number") {
      super(capacityOrCollection);
      return;
    }

    if (capacityOrCollection === null || capacityOrCollection === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    super(capacityOrCollection);
  }

  public isTypeArgumentAssignableFrom(
    typeBounds: Map<string, BaseType>,
    typeArgument: BaseTypeArgument,
  ): boolean {
    if (typeArgument === null || typeArgument === undefined) {
      throw javaError("NullPointerException");
    }

    if (typeArgument.constructor !== TypeArguments) {
      return false;
    }

    const otherArguments = typeArgument as TypeArguments;

    if (this.size() !== otherArguments.size()) {
      return false;
    }

    const iterator1 = this.iterator();
    const iterator2 = otherArguments.iterator();

    while (iterator1.hasNext()) {
      const current = iterator1.next();
      const other = iterator2.next();

      if (current === null || current === undefined) {
        throw javaError("NullPointerException");
      }

      if (!current.isTypeArgumentAssignableFrom(typeBounds, other)) {
        return false;
      }
    }

    return true;
  }

  public isTypeArgumentList(): boolean {
    return true;
  }

  public getTypeArgumentFirst(): TypeArgument {
    return this.getFirst();
  }

  public getTypeArgumentList(): DefaultList<TypeArgument> {
    return this;
  }

  public typeArgumentSize(): number {
    return this.size();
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

  public acceptTypeArgumentVisitor(visitor: TypeArgumentVisitor): void {
    visitor.visitTypeArguments(this);
  }
}
