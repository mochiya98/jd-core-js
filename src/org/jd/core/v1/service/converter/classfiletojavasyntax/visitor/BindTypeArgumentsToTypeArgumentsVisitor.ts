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
import { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";
import { TypeArgumentToTypeVisitor } from "./TypeArgumentToTypeVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function acceptRequired(
  visitable: TypeArgumentVisitable | null | undefined,
  visitor: BindTypeArgumentsToTypeArgumentsVisitor,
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
  value: unknown,
): TypeArgument {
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

export class BindTypeArgumentsToTypeArgumentsVisitor extends AbstractTypeArgumentVisitor {
  protected readonly typeArgumentToTypeVisitor = new TypeArgumentToTypeVisitor();
  protected bindings: Map<string | null, TypeArgument | null> | null = null;
  protected result: BaseTypeArgument | null = null;

  public setBindings(
    bindings: Map<string | null, TypeArgument | null>,
  ): void {
    this.bindings = bindings;
  }

  public init(): void {
    this.result = null;
  }

  public getTypeArgument(): BaseTypeArgument | null {
    if (
      this.result === null ||
      this.result === undefined ||
      ObjectType.TYPE_OBJECT.equals(this.result)
    ) {
      return null;
    }

    return this.result;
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

          if (this.result === null || this.result === undefined) {
            return;
          }
          newTypes.add(castTypeArgument(this.result));
        }

        this.result = newTypes;
      }
    }
  }

  public override visitDiamondTypeArgument(argument: DiamondTypeArgument): void {
    this.result = argument;
  }

  public override visitWildcardExtendsTypeArgument(
    argument: WildcardExtendsTypeArgument,
  ): void {
    if (argument === null || argument === undefined) {
      throw javaError("NullPointerException");
    }

    const type = argument.getType();
    acceptRequired(type, this);

    if (this.result === WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT) {
      this.result = WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;
    } else if (this.result === type) {
      this.result = argument;
    } else if (ObjectType.TYPE_OBJECT.equals(this.result)) {
      this.result = WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;
    } else if (this.result !== null && this.result !== undefined) {
      this.typeArgumentToTypeVisitor.init();
      this.result.acceptTypeArgumentVisitor(this.typeArgumentToTypeVisitor);
      const typeResult = this.typeArgumentToTypeVisitor.getType();

      if (ObjectType.TYPE_OBJECT.equals(typeResult)) {
        this.result = WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;
      } else {
        this.result = new WildcardExtendsTypeArgument(castType(typeResult));
      }
    }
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
    } else {
      acceptRequired(typeArguments, this);

      if (typeArguments === this.result) {
        this.result = type;
      } else if (this.result !== null && this.result !== undefined) {
        this.result = type.createType(this.result);
      }
    }
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    const outerType = type.getOuterType();
    acceptRequired(outerType, this);

    let typeArguments = type.getTypeArguments();

    if (outerType === this.result) {
      if (typeArguments === null || typeArguments === undefined) {
        this.result = type;
      } else {
        acceptRequired(typeArguments, this);

        if (typeArguments === this.result) {
          this.result = type;
        } else if (this.result !== null && this.result !== undefined) {
          this.result = type.createType(this.result);
        }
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

  public override visitWildcardSuperTypeArgument(
    argument: WildcardSuperTypeArgument,
  ): void {
    if (argument === null || argument === undefined) {
      throw javaError("NullPointerException");
    }

    const type = argument.getType();
    acceptRequired(type, this);

    if (this.result === WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT) {
      this.result = WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;
    } else if (this.result === type) {
      this.result = argument;
    } else if (this.result !== null && this.result !== undefined) {
      this.typeArgumentToTypeVisitor.init();
      this.result.acceptTypeArgumentVisitor(this.typeArgumentToTypeVisitor);
      this.result = new WildcardSuperTypeArgument(
        this.typeArgumentToTypeVisitor.getType(),
      );
    }
  }

  public override visitGenericType(type: GenericType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    const name = type.getName();
    const bindings = this.bindings;

    if (bindings === null || bindings === undefined) {
      throw javaError("NullPointerException");
    }

    const binding = bindings.get(name);

    if (binding === null || binding === undefined) {
      this.result = null;
    } else {
      const typeArgument = castTypeArgument(binding);

      if (isType(typeArgument)) {
        this.result = typeArgument.createType(type.getDimension());
      } else {
        this.result = typeArgument;
      }
    }
  }

  public override visitWildcardTypeArgument(
    argument: WildcardTypeArgument,
  ): void {
    this.result = argument;
  }
}
