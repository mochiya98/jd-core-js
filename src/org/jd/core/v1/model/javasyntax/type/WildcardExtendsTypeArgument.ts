/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseType } from "./BaseType.ts";
import type { BaseTypeArgument } from "./BaseTypeArgument.ts";
import type { Type } from "./Type.ts";
import type { TypeArgument } from "./TypeArgument.ts";
import type { TypeArgumentVisitor } from "./TypeArgumentVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

let nextIdentityHash = 1;
const identityHashes = new WeakMap<object, number>();

function javaObjectEquals(left: object, right: unknown): boolean {
  const equals = (left as { equals?: (other: unknown) => boolean }).equals;
  return typeof equals === "function" ? equals.call(left, right) : left === right;
}

function javaObjectHashCode(value: object): number {
  const hashCode = (value as { hashCode?: () => number }).hashCode;

  if (typeof hashCode === "function") {
    return hashCode.call(value) | 0;
  }

  const existing = identityHashes.get(value);

  if (existing !== undefined) {
    return existing;
  }

  const assigned = nextIdentityHash | 0;
  nextIdentityHash = (nextIdentityHash + 1) | 0;
  identityHashes.set(value, assigned);
  return assigned;
}

function isType(typeArgument: BaseTypeArgument): typeArgument is Type {
  const candidate = typeArgument as Partial<Type>;

  return (
    typeof candidate.getName === "function" &&
    typeof candidate.getDescriptor === "function" &&
    typeof candidate.getDimension === "function" &&
    typeof candidate.createType === "function" &&
    typeof candidate.acceptTypeVisitor === "function"
  );
}

export class WildcardExtendsTypeArgument implements TypeArgument {
  protected type: Type | null;

  public constructor(type: Type | null) {
    this.type = type;
  }

  public getType(): Type {
    return this.type as Type;
  }

  public isTypeArgumentAssignableFrom(
    typeBounds: Map<string, BaseType>,
    typeArgument: BaseTypeArgument,
  ): boolean {
    if (typeArgument === null || typeArgument === undefined) {
      throw javaError("NullPointerException");
    }

    if (typeArgument.isWildcardExtendsTypeArgument()) {
      const candidateType = typeArgument.getType();
      const type = this.type;

      if (type === null) {
        throw javaError("NullPointerException");
      }

      return type.isTypeArgumentAssignableFrom(typeBounds, candidateType);
    }

    if (isType(typeArgument)) {
      const type = this.type;

      if (type === null) {
        throw javaError("NullPointerException");
      }

      return type.isTypeArgumentAssignableFrom(typeBounds, typeArgument);
    }

    return false;
  }

  public equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }

    if (
      other === null ||
      typeof other !== "object" ||
      this.constructor !== other.constructor
    ) {
      return false;
    }

    const that = other as WildcardExtendsTypeArgument;

    return this.type !== null
      ? javaObjectEquals(this.type, that.type)
      : that.type === null;
  }

  public hashCode(): number {
    return (
      957014778 +
      (this.type !== null ? javaObjectHashCode(this.type) : 0)
    ) | 0;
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
    return true;
  }

  public isWildcardSuperTypeArgument(): boolean {
    return false;
  }

  public isWildcardTypeArgument(): boolean {
    return false;
  }

  public acceptTypeArgumentVisitor(visitor: TypeArgumentVisitor): void {
    visitor.visitWildcardExtendsTypeArgument(this);
  }

  public toString(): string {
    return "WildcardExtendsTypeArgument{? extends " + String(this.type) + "}";
  }
}
