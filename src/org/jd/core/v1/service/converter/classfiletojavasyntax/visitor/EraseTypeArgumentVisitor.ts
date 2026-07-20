/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeVisitor } from "../../../../model/javasyntax/type/TypeVisitor.ts";
import { Types } from "../../../../model/javasyntax/type/Types.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function acceptRequired(
  type: Type | null | undefined,
  visitor: EraseTypeArgumentVisitor,
): void {
  if (type === null || type === undefined) {
    throw javaError("NullPointerException");
  }

  type.acceptTypeVisitor(visitor);
}

function isType(value: BaseType): value is Type {
  const candidate = value as Partial<Record<keyof Type, unknown>>;

  return (
    typeof candidate.getName === "function" &&
    typeof candidate.getDescriptor === "function" &&
    typeof candidate.getDimension === "function" &&
    typeof candidate.createType === "function" &&
    typeof candidate.acceptTypeVisitor === "function"
  );
}

function castType(value: BaseType | null | undefined): Type {
  if (value === null || value === undefined) {
    return value as unknown as Type;
  }
  if (!isType(value)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castObjectType(value: BaseType | null | undefined): ObjectType {
  if (value === null || value === undefined) {
    return value as unknown as ObjectType;
  }
  if (!(value instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }

  return value;
}

export class EraseTypeArgumentVisitor
  implements
    TypeVisitor<PrimitiveType, ObjectType, InnerObjectType, Types, GenericType>
{
  protected result: BaseType | null = null;

  public init(): void {
    this.result = null;
  }

  public getBaseType(): BaseType | null {
    return this.result;
  }

  public visitPrimitiveType(type: PrimitiveType): void {
    this.result = type;
  }

  public visitObjectType(type: ObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    this.result = type.createType(null);
  }

  public visitGenericType(_type: GenericType): void {
    this.result = ObjectType.TYPE_OBJECT;
  }

  public visitInnerObjectType(type: InnerObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    const outerType = type.getOuterType();
    acceptRequired(outerType, this);

    if (this.result === outerType) {
      this.result = type.createType(null);
    } else {
      this.result = new InnerObjectType(
        type.getInternalName(),
        type.getQualifiedName(),
        type.getName(),
        null,
        type.getDimension(),
        castObjectType(this.result),
      );
    }
  }

  public visitTypes(types: Types): void {
    if (types === null || types === undefined) {
      throw javaError("NullPointerException");
    }

    const size = types.size();
    let index = 0;

    for (; index < size; index++) {
      const type = types.get(index);
      acceptRequired(type, this);

      if (this.result !== type) {
        break;
      }
    }

    if (index === size) {
      this.result = types;
      return;
    }

    const newTypes = new Types(size);

    for (let prefixIndex = 0; prefixIndex < index; prefixIndex++) {
      newTypes.add(types.get(prefixIndex));
    }

    newTypes.add(castType(this.result));

    for (index++; index < size; index++) {
      const type = types.get(index);
      acceptRequired(type, this);
      newTypes.add(castType(this.result));
    }

    this.result = newTypes;
  }
}
