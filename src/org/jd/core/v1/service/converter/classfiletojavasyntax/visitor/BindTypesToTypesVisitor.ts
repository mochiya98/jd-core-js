/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractNopTypeVisitor } from "../../../../model/javasyntax/type/AbstractNopTypeVisitor.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../../../model/javasyntax/type/TypeArgument.ts";
import type { TypeArgumentVisitable } from "../../../../model/javasyntax/type/TypeArgumentVisitable.ts";
import { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import { Types } from "../../../../model/javasyntax/type/Types.ts";
import { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";
import { BindTypeArgumentsToTypeArgumentsVisitor } from "./BindTypeArgumentsToTypeArgumentsVisitor.ts";
import { TypeArgumentToTypeVisitor } from "./TypeArgumentToTypeVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function acceptRequiredType(
  type: Type | null | undefined,
  visitor: BindTypesToTypesVisitor,
): void {
  if (type === null || type === undefined) {
    throw javaError("NullPointerException");
  }

  type.acceptTypeVisitor(visitor);
}

function acceptRequiredTypeArgument(
  typeArgument: TypeArgumentVisitable | null | undefined,
  visitor: BindTypeArgumentsToTypeArgumentsVisitor | TypeArgumentToTypeVisitor,
): void {
  if (typeArgument === null || typeArgument === undefined) {
    throw javaError("NullPointerException");
  }

  typeArgument.acceptTypeArgumentVisitor(visitor);
}

function isType(value: unknown): value is Type {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) {
    return false;
  }

  const candidate = value as Partial<Record<keyof Type, unknown>>;

  return (
    typeof candidate.getName === "function" &&
    typeof candidate.getDescriptor === "function" &&
    typeof candidate.getDimension === "function" &&
    typeof candidate.createType === "function" &&
    typeof candidate.acceptTypeVisitor === "function"
  );
}

function castType(value: unknown): Type {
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

function castTypeArgument(value: unknown): TypeArgument {
  if (value === null || value === undefined) {
    return value as unknown as TypeArgument;
  }

  const candidate = value as Partial<TypeArgument>;
  if (
    value instanceof TypeArguments ||
    typeof candidate.acceptTypeArgumentVisitor !== "function" ||
    typeof candidate.isTypeArgumentAssignableFrom !== "function"
  ) {
    throw javaError("ClassCastException");
  }

  return value as TypeArgument;
}

export class BindTypesToTypesVisitor extends AbstractNopTypeVisitor<
  PrimitiveType,
  ObjectType,
  InnerObjectType,
  Types,
  GenericType
> {
  protected readonly typeArgumentToTypeVisitor = new TypeArgumentToTypeVisitor();
  protected readonly bindTypeArgumentsToTypeArgumentsVisitor =
    new BindTypeArgumentsToTypeArgumentsVisitor();

  protected bindings: Map<string | null, TypeArgument | null> | null = null;
  protected result: BaseType | null = null;

  public setBindings(
    bindings: Map<string | null, TypeArgument | null>,
  ): void {
    this.bindings = bindings;
    this.bindTypeArgumentsToTypeArgumentsVisitor.setBindings(bindings);
  }

  public init(): void {
    this.result = null;
  }

  public getType(): BaseType | null {
    return this.result;
  }

  public override visitPrimitiveType(type: PrimitiveType): void {
    this.result = type;
  }

  public override visitObjectType(type: ObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    const typeArguments = type.getTypeArguments();

    if (typeArguments === null || typeArguments === undefined) {
      this.result = type;
      return;
    }

    this.bindTypeArgumentsToTypeArgumentsVisitor.init();
    acceptRequiredTypeArgument(
      typeArguments,
      this.bindTypeArgumentsToTypeArgumentsVisitor,
    );
    const boundTypeArguments =
      this.bindTypeArgumentsToTypeArgumentsVisitor.getTypeArgument();

    this.result =
      typeArguments === boundTypeArguments
        ? type
        : type.createType(boundTypeArguments);
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    const outerType = type.getOuterType();
    acceptRequiredType(outerType, this);

    let typeArguments: BaseTypeArgument | null = type.getTypeArguments();

    if (type.getOuterType() === this.result) {
      if (typeArguments === null || typeArguments === undefined) {
        this.result = type;
      } else {
        this.bindTypeArgumentsToTypeArgumentsVisitor.init();
        acceptRequiredTypeArgument(
          typeArguments,
          this.bindTypeArgumentsToTypeArgumentsVisitor,
        );
        const boundTypeArguments =
          this.bindTypeArgumentsToTypeArgumentsVisitor.getTypeArgument();

        this.result =
          typeArguments === boundTypeArguments
            ? type
            : type.createType(boundTypeArguments);
      }
      return;
    }

    const outerObjectType = castObjectType(this.result);

    if (typeArguments !== null && typeArguments !== undefined) {
      this.bindTypeArgumentsToTypeArgumentsVisitor.init();
      acceptRequiredTypeArgument(
        typeArguments,
        this.bindTypeArgumentsToTypeArgumentsVisitor,
      );
      typeArguments =
        this.bindTypeArgumentsToTypeArgumentsVisitor.getTypeArgument();

      if (typeArguments === WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT) {
        typeArguments = null;
      }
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

  public override visitGenericType(type: GenericType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    const bindings = this.bindings;
    if (bindings === null || bindings === undefined) {
      throw javaError("NullPointerException");
    }

    const rawTypeArgument = bindings.get(type.getName());

    if (rawTypeArgument === null || rawTypeArgument === undefined) {
      this.result = ObjectType.TYPE_OBJECT.createType(type.getDimension());
      return;
    }

    const typeArgument = castTypeArgument(rawTypeArgument);

    if (typeArgument === WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT) {
      this.result = ObjectType.TYPE_OBJECT.createType(type.getDimension());
      return;
    }

    this.typeArgumentToTypeVisitor.init();
    acceptRequiredTypeArgument(typeArgument, this.typeArgumentToTypeVisitor);
    const boundType = this.typeArgumentToTypeVisitor.getType();

    if (boundType === null || boundType === undefined) {
      throw javaError("NullPointerException");
    }

    this.result = boundType.createType(
      boundType.getDimension() + type.getDimension(),
    );
  }

  public override visitTypes(types: Types): void {
    if (types === null || types === undefined) {
      throw javaError("NullPointerException");
    }

    const size = types.size();
    let index = 0;

    for (; index < size; index++) {
      const type = castType(types.get(index));
      acceptRequiredType(type, this);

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
      newTypes.add(castType(types.get(prefixIndex)));
    }

    newTypes.add(castType(this.result));

    for (index++; index < size; index++) {
      const type = castType(types.get(index));
      acceptRequiredType(type, this);
      newTypes.add(castType(this.result));
    }

    this.result = newTypes;
  }
}
