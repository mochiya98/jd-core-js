/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractTypeArgumentVisitor } from "../../../../model/javasyntax/type/AbstractTypeArgumentVisitor.ts";
import type { DiamondTypeArgument } from "../../../../model/javasyntax/type/DiamondTypeArgument.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArgumentVisitable } from "../../../../model/javasyntax/type/TypeArgumentVisitable.ts";
import type { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import type { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import type { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import type { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function acceptRequired(
  visitable: TypeArgumentVisitable | null | undefined,
  visitor: TypeArgumentToTypeVisitor,
): void {
  if (visitable === null || visitable === undefined) {
    throw javaError("NullPointerException");
  }
  visitable.acceptTypeArgumentVisitor(visitor);
}

export class TypeArgumentToTypeVisitor extends AbstractTypeArgumentVisitor {
  protected type: Type | null = null;

  public init(): void {
    this.type = null;
  }

  public getType(): Type | null {
    return this.type;
  }

  public override visitDiamondTypeArgument(
    _argument: DiamondTypeArgument,
  ): void {
    this.type = ObjectType.TYPE_OBJECT;
  }

  public override visitWildcardTypeArgument(
    _argument: WildcardTypeArgument,
  ): void {
    this.type = ObjectType.TYPE_OBJECT;
  }

  public override visitPrimitiveType(type: PrimitiveType): void {
    this.type = type;
  }

  public override visitObjectType(type: ObjectType): void {
    this.type = type;
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    this.type = type;
  }

  public override visitGenericType(type: GenericType): void {
    this.type = type;
  }

  public override visitWildcardExtendsTypeArgument(
    argument: WildcardExtendsTypeArgument,
  ): void {
    if (argument === null || argument === undefined) {
      throw javaError("NullPointerException");
    }
    acceptRequired(argument.getType(), this);
  }

  public override visitWildcardSuperTypeArgument(
    argument: WildcardSuperTypeArgument,
  ): void {
    if (argument === null || argument === undefined) {
      throw javaError("NullPointerException");
    }
    acceptRequired(argument.getType(), this);
  }

  public override visitTypeArguments(argumentsList: TypeArguments): void {
    if (argumentsList === null || argumentsList === undefined) {
      throw javaError("NullPointerException");
    }

    if (argumentsList.isEmpty()) {
      this.type = ObjectType.TYPE_UNDEFINED_OBJECT;
    } else {
      acceptRequired(argumentsList.getFirst(), this);
    }
  }


}
