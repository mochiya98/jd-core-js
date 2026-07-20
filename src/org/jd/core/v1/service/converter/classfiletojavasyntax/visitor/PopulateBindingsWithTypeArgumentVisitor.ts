/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import type { DiamondTypeArgument } from "../../../../model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../../../model/javasyntax/type/TypeArgument.ts";
import type { TypeArgumentVisitable } from "../../../../model/javasyntax/type/TypeArgumentVisitable.ts";
import type { TypeArgumentVisitor } from "../../../../model/javasyntax/type/TypeArgumentVisitor.ts";
import { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";
import { TypeMaker } from "../util/TypeMaker.ts";
import { TypeArgumentToTypeVisitor } from "./TypeArgumentToTypeVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function javaEquals(left: object, right: unknown): boolean {
  const equals = (left as { equals?: (other: unknown) => boolean }).equals;
  return typeof equals === "function" ? equals.call(left, right) : left === right;
}

function acceptRequired(
  visitable: TypeArgumentVisitable | null | undefined,
  visitor: TypeArgumentVisitor,
): void {
  if (visitable === null || visitable === undefined) {
    throw javaError("NullPointerException");
  }
  visitable.acceptTypeArgumentVisitor(visitor);
}

function requireType(type: Type | null | undefined): Type {
  if (type === null || type === undefined) {
    throw javaError("NullPointerException");
  }
  return type;
}

function castType(value: BaseTypeArgument | null | undefined): Type {
  if (value === null || value === undefined) {
    return value as unknown as Type;
  }

  const candidate = value as Partial<Record<keyof Type, unknown>>;
  if (
    typeof candidate.getName !== "function" ||
    typeof candidate.getDescriptor !== "function" ||
    typeof candidate.getDimension !== "function" ||
    typeof candidate.createType !== "function" ||
    typeof candidate.acceptTypeVisitor !== "function"
  ) {
    throw javaError("ClassCastException");
  }

  return value as Type;
}

function castObjectType(value: Type | null | undefined): ObjectType {
  if (value === null || value === undefined) {
    return value as unknown as ObjectType;
  }
  if (!(value instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }
  return value;
}

export class PopulateBindingsWithTypeArgumentVisitor
  implements
    TypeArgumentVisitor<
      TypeArguments,
      DiamondTypeArgument,
      WildcardExtendsTypeArgument,
      WildcardSuperTypeArgument,
      WildcardTypeArgument,
      PrimitiveType,
      ObjectType,
      InnerObjectType,
      GenericType
    >
{
  protected typeArgumentToTypeVisitor = new TypeArgumentToTypeVisitor();
  protected typeMaker: TypeMaker;
  protected contextualTypeBounds: Map<string | null, BaseType | null> | null =
    null;
  protected bindings: Map<string | null, TypeArgument | null> | null = null;
  protected typeBounds: Map<string | null, BaseType | null> | null = null;
  protected current: BaseTypeArgument | null;

  public constructor(typeMaker: TypeMaker) {
    this.typeMaker = typeMaker;
    this.current = null;
  }

  public init(
    contextualTypeBounds: Map<string | null, BaseType | null>,
    bindings: Map<string | null, TypeArgument | null>,
    typeBounds: Map<string | null, BaseType | null>,
    typeArgument: BaseTypeArgument | null,
  ): void {
    this.contextualTypeBounds = contextualTypeBounds;
    this.bindings = bindings;
    this.typeBounds = typeBounds;
    this.current = typeArgument;
  }

  public visitTypeArguments(argumentsList: TypeArguments): void {
    if (this.current !== null && this.current !== undefined) {
      if (this.current.isTypeArgumentList()) {
        if (argumentsList === null || argumentsList === undefined) {
          throw javaError("NullPointerException");
        }

        const typeArgumentIterator = argumentsList.iterator();
        const typeGenericArgumentIterator =
          this.current.getTypeArgumentList().iterator();

        while (
          typeArgumentIterator.hasNext() &&
          typeGenericArgumentIterator.hasNext()
        ) {
          this.current = typeGenericArgumentIterator.next();
          acceptRequired(typeArgumentIterator.next(), this);
        }
      }
    }
  }

  public visitGenericType(type: GenericType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    const typeName = type.getName();

    if (this.bindings === null || this.bindings === undefined) {
      throw javaError("NullPointerException");
    }

    if (this.bindings.has(typeName)) {
      const typeArgument = this.bindings.get(typeName) ?? null;

      if (this.current !== null && this.current !== undefined) {
        if (this.current.isGenericTypeArgument()) {
          if (
            this.contextualTypeBounds === null ||
            this.contextualTypeBounds === undefined
          ) {
            throw javaError("NullPointerException");
          }
          const contextualBound = this.contextualTypeBounds.get(typeName) ?? null;

          if (this.typeBounds === null || this.typeBounds === undefined) {
            throw javaError("NullPointerException");
          }
          const currentName = castType(this.current).getName();
          const currentBound = this.typeBounds.get(currentName) ?? null;

          if (!this.boundsEqual(contextualBound, currentBound)) {
            return;
          }
        }

        if (typeArgument === null) {
          this.bindings.set(
            typeName,
            this.checkTypeClassCheckDimensionAndReturnCurrentAsTypeArgument(type),
          );
        } else if (!javaEquals(this.current as object, typeArgument)) {
          this.typeArgumentToTypeVisitor.init();
          acceptRequired(typeArgument, this.typeArgumentToTypeVisitor);
          const t1 = requireType(this.typeArgumentToTypeVisitor.getType());

          this.typeArgumentToTypeVisitor.init();
          acceptRequired(this.current, this.typeArgumentToTypeVisitor);
          const t2 = requireType(this.typeArgumentToTypeVisitor.getType());

          if (!javaEquals(t1.createType(0) as object, t2.createType(0))) {
            if (t1.isObjectType() && t2.isObjectType()) {
              const ot1 = castObjectType(t1);
              const ot2 = castObjectType(
                t2.createType(
                  (t2.getDimension() - type.getDimension()) | 0,
                ),
              );

              if (
                this.typeMaker === null ||
                this.typeMaker === undefined
              ) {
                throw javaError("NullPointerException");
              }

              const typeBounds = this.typeBounds as unknown as Map<
                string,
                BaseType
              >;

              if (!this.typeMaker.isAssignable(typeBounds, ot1, ot2)) {
                if (this.typeMaker.isAssignable(typeBounds, ot2, ot1)) {
                  this.bindings.set(
                    typeName,
                    this.checkTypeClassCheckDimensionAndReturnCurrentAsTypeArgument(
                      type,
                    ),
                  );
                } else {
                  this.bindings.set(
                    typeName,
                    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
                  );
                }
              }
            }
          }
        }
      }
    }
  }

  private boundsEqual(
    first: BaseType | null,
    second: BaseType | null,
  ): boolean {
    return second === null || javaEquals(second as object, first);
  }

  protected checkTypeClassCheckDimensionAndReturnCurrentAsTypeArgument(
    type: GenericType,
  ): TypeArgument {
    if (this.current !== null && this.current !== undefined) {
      if (this.current.isObjectTypeArgument()) {
        const objectType = this.current as ObjectType;
        const internalName = objectType.getInternalName();

        if (internalName === null || internalName === undefined) {
          throw javaError("NullPointerException");
        }

        if (
          objectType.getTypeArguments() === null &&
          internalName === ObjectType.TYPE_CLASS.getInternalName()
        ) {
          return ObjectType.TYPE_CLASS_WILDCARD.createType(
            (objectType.getDimension() - type.getDimension()) | 0,
          ) as TypeArgument;
        }

        return objectType.createType(
          (objectType.getDimension() - type.getDimension()) | 0,
        ) as TypeArgument;
      }

      if (
        this.current.isInnerObjectTypeArgument() ||
        this.current.isGenericTypeArgument() ||
        this.current.isPrimitiveTypeArgument()
      ) {
        const currentType = castType(this.current);
        return currentType.createType(
          (currentType.getDimension() - type.getDimension()) | 0,
        ) as TypeArgument;
      }

      return this.current.getTypeArgumentFirst();
    }

    throw javaError("NullPointerException");
  }

  public visitWildcardExtendsTypeArgument(
    type: WildcardExtendsTypeArgument,
  ): void {
    if (this.current !== null && this.current !== undefined) {
      if (this.current.isWildcardExtendsTypeArgument()) {
        this.current = this.current.getType();
      }

      if (type === null || type === undefined) {
        throw javaError("NullPointerException");
      }
      acceptRequired(type.getType(), this);
    }
  }

  public visitWildcardSuperTypeArgument(type: WildcardSuperTypeArgument): void {
    if (this.current !== null && this.current !== undefined) {
      if (this.current.isWildcardSuperTypeArgument()) {
        this.current = this.current.getType();
      }

      if (type === null || type === undefined) {
        throw javaError("NullPointerException");
      }
      acceptRequired(type.getType(), this);
    }
  }

  public visitObjectType(type: ObjectType): void {
    if (this.current !== null && this.current !== undefined) {
      if (type === null || type === undefined) {
        throw javaError("NullPointerException");
      }

      if (type.getTypeArguments() !== null) {
        if (
          this.current.isObjectTypeArgument() ||
          this.current.isInnerObjectTypeArgument()
        ) {
          this.current = (this.current as ObjectType).getTypeArguments();
          acceptRequired(type.getTypeArguments(), this);
        }
      }
    }
  }

  public visitInnerObjectType(type: InnerObjectType): void {
    if (this.current !== null && this.current !== undefined) {
      if (type === null || type === undefined) {
        throw javaError("NullPointerException");
      }

      if (
        type.getTypeArguments() !== null &&
        this.current.isInnerObjectTypeArgument()
      ) {
        this.current = (this.current as InnerObjectType).getTypeArguments();
        acceptRequired(type.getTypeArguments(), this);
      }
    }
  }

  public visitDiamondTypeArgument(_argument: DiamondTypeArgument): void {}

  public visitWildcardTypeArgument(_type: WildcardTypeArgument): void {}

  public visitPrimitiveType(_type: PrimitiveType): void {}
}
