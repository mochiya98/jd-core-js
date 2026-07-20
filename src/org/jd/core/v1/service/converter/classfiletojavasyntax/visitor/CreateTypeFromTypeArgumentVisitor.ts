/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DiamondTypeArgument } from "../../../../model/javasyntax/type/DiamondTypeArgument.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArgumentVisitor } from "../../../../model/javasyntax/type/TypeArgumentVisitor.ts";
import type { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import type { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import type { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import type { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class CreateTypeFromTypeArgumentVisitor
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
  protected type: Type | null;

  public constructor() {
    this.type = null;
  }

  public init(): void {
    this.type = null;
  }

  public getType(): Type | null {
    return this.type;
  }

  public visitTypeArguments(_arguments: TypeArguments): void {
    this.type = null;
  }

  public visitDiamondTypeArgument(_argument: DiamondTypeArgument): void {
    this.type = null;
  }

  public visitWildcardTypeArgument(_type: WildcardTypeArgument): void {
    this.type = null;
  }

  public visitWildcardExtendsTypeArgument(
    type: WildcardExtendsTypeArgument,
  ): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    this.type = type.getType();
  }

  public visitWildcardSuperTypeArgument(type: WildcardSuperTypeArgument): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    this.type = type.getType();
  }

  public visitPrimitiveType(type: PrimitiveType): void {
    this.type = type;
  }

  public visitObjectType(type: ObjectType): void {
    this.type = type;
  }

  public visitInnerObjectType(type: InnerObjectType): void {
    this.type = type;
  }

  public visitGenericType(type: GenericType): void {
    this.type = type;
  }
}
