/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractTypeArgumentVisitor } from "../../../../model/javasyntax/type/AbstractTypeArgumentVisitor.ts";
import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import type { DiamondTypeArgument } from "../../../../model/javasyntax/type/DiamondTypeArgument.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../../../model/javasyntax/type/TypeArgument.ts";
import type { TypeArgumentVisitable } from "../../../../model/javasyntax/type/TypeArgumentVisitable.ts";
import { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import type { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function acceptRequired(
  visitable: TypeArgumentVisitable | null | undefined,
  visitor: UpdateClassTypeArgumentsVisitor,
): void {
  if (visitable === null || visitable === undefined) {
    throw javaError("NullPointerException");
  }

  visitable.acceptTypeArgumentVisitor(visitor);
}

function isType(value: BaseTypeArgument): value is Type {
  const candidate = value as Partial<Record<keyof Type, unknown>>;

  return (
    typeof candidate.getName === "function" &&
    typeof candidate.getDescriptor === "function" &&
    typeof candidate.getDimension === "function" &&
    typeof candidate.createType === "function" &&
    typeof candidate.acceptTypeVisitor === "function"
  );
}

function castType(value: BaseTypeArgument | null | undefined): Type {
  if (value === null || value === undefined) {
    return value as unknown as Type;
  }
  if (!isType(value)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castObjectType(
  value: BaseTypeArgument | null | undefined,
): ObjectType {
  if (value === null || value === undefined) {
    return value as unknown as ObjectType;
  }
  if (!(value instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castTypeArgument(
  value: BaseTypeArgument | null | undefined,
): TypeArgument {
  if (value === null || value === undefined) {
    return value as unknown as TypeArgument;
  }
  if (value instanceof TypeArguments) {
    throw javaError("ClassCastException");
  }

  return value as TypeArgument;
}

export class UpdateClassTypeArgumentsVisitor extends AbstractTypeArgumentVisitor {
  protected result: BaseTypeArgument | null = null;

  public init(): void {
    this.result = null;
  }

  public getTypeArgument(): BaseTypeArgument | null {
    return this.result;
  }

  public override visitWildcardExtendsTypeArgument(
    argument: WildcardExtendsTypeArgument,
  ): void {
    if (argument === null || argument === undefined) {
      throw javaError("NullPointerException");
    }

    const type = argument.getType();
    acceptRequired(type, this);

    this.result =
      this.result === type
        ? argument
        : new WildcardExtendsTypeArgument(castType(this.result));
  }

  public override visitWildcardSuperTypeArgument(
    argument: WildcardSuperTypeArgument,
  ): void {
    if (argument === null || argument === undefined) {
      throw javaError("NullPointerException");
    }

    const type = argument.getType();
    acceptRequired(type, this);

    this.result =
      this.result === type
        ? argument
        : new WildcardSuperTypeArgument(castType(this.result));
  }

  public override visitDiamondTypeArgument(argument: DiamondTypeArgument): void {
    this.result = argument;
  }

  public override visitWildcardTypeArgument(argument: WildcardTypeArgument): void {
    this.result = argument;
  }

  public override visitPrimitiveType(type: PrimitiveType): void {
    this.result = type;
  }

  public override visitGenericType(type: GenericType): void {
    this.result = type;
  }

  public override visitObjectType(type: ObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    const typeArguments = type.getTypeArguments();

    if (typeArguments === null || typeArguments === undefined) {
      const internalName = type.getInternalName();

      if (internalName === null || internalName === undefined) {
        throw javaError("NullPointerException");
      }

      this.result =
        internalName === ObjectType.TYPE_CLASS.getInternalName()
          ? ObjectType.TYPE_CLASS_WILDCARD
          : type;
    } else {
      acceptRequired(typeArguments, this);

      if (this.result === typeArguments) {
        this.result = type;
      } else {
        this.result = type.createType(typeArguments);
      }
    }
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    acceptRequired(type.getOuterType(), this);

    let typeArguments = type.getTypeArguments();

    if (type.getOuterType() === this.result) {
      if (typeArguments === null || typeArguments === undefined) {
        this.result = type;
      } else {
        acceptRequired(typeArguments, this);
        this.result =
          this.result === typeArguments ? type : type.createType(this.result);
      }
    } else {
      const outerObjectType = castObjectType(this.result);

      if (typeArguments !== null && typeArguments !== undefined) {
        acceptRequired(typeArguments, this);
        typeArguments = this.result;
      }

      this.result = new InnerObjectType(
        type.getInternalName(),
        type.getQualifiedName(),
        type.getName(),
        typeArguments,
        type.getDimension(),
        outerObjectType,
      );
    }
  }

  public override visitTypeArguments(argumentsList: TypeArguments): void {
    if (argumentsList === null || argumentsList === undefined) {
      throw javaError("NullPointerException");
    }

    const size = argumentsList.size();
    let index = 0;

    for (; index < size; index++) {
      const typeArgument = argumentsList.get(index);
      acceptRequired(typeArgument, this);

      if (this.result !== typeArgument) {
        break;
      }
    }

    if (this.result !== null && this.result !== undefined) {
      if (index === size) {
        this.result = argumentsList;
      } else {
        const newTypes = new TypeArguments(size);

        for (let prefixIndex = 0; prefixIndex < index; prefixIndex++) {
          newTypes.add(argumentsList.get(prefixIndex));
        }
        newTypes.add(castTypeArgument(this.result));

        for (index++; index < size; index++) {
          const typeArgument = argumentsList.get(index);
          acceptRequired(typeArgument, this);
          newTypes.add(castTypeArgument(this.result));
        }

        this.result = newTypes;
      }
    }
  }
}
