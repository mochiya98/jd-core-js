/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DiamondTypeArgument } from "./DiamondTypeArgument.ts";
import type { GenericType } from "./GenericType.ts";
import type { InnerObjectType } from "./InnerObjectType.ts";
import type { ObjectType } from "./ObjectType.ts";
import type { PrimitiveType } from "./PrimitiveType.ts";
import type { TypeArgumentVisitable } from "./TypeArgumentVisitable.ts";
import type { TypeArgumentVisitor } from "./TypeArgumentVisitor.ts";
import type { TypeArguments } from "./TypeArguments.ts";
import type { WildcardExtendsTypeArgument } from "./WildcardExtendsTypeArgument.ts";
import type { WildcardSuperTypeArgument } from "./WildcardSuperTypeArgument.ts";
import type { WildcardTypeArgument } from "./WildcardTypeArgument.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export abstract class AbstractTypeArgumentVisitor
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
  public visitTypeArguments(argumentsList: TypeArguments): void {
    for (const typeArgument of argumentsList) {
      this.acceptRequired(typeArgument);
    }
  }

  public visitDiamondTypeArgument(_argument: DiamondTypeArgument): void {}

  public visitWildcardExtendsTypeArgument(
    argument: WildcardExtendsTypeArgument,
  ): void {
    this.acceptRequired(argument.getType());
  }

  public visitPrimitiveType(_type: PrimitiveType): void {}

  public visitObjectType(type: ObjectType): void {
    this.safeAccept(type.getTypeArguments());
  }

  public visitInnerObjectType(type: InnerObjectType): void {
    this.acceptRequired(type.getOuterType());
    this.safeAccept(type.getTypeArguments());
  }

  public visitWildcardSuperTypeArgument(
    argument: WildcardSuperTypeArgument,
  ): void {
    this.acceptRequired(argument.getType());
  }

  public visitGenericType(_type: GenericType): void {}

  public visitWildcardTypeArgument(_argument: WildcardTypeArgument): void {}

  protected safeAccept(visitable: TypeArgumentVisitable | null): void {
    if (visitable !== null && visitable !== undefined) {
      visitable.acceptTypeArgumentVisitor(this);
    }
  }

  private acceptRequired(
    visitable: TypeArgumentVisitable | null | undefined,
  ): void {
    if (visitable === null || visitable === undefined) {
      throw javaError("NullPointerException");
    }

    visitable.acceptTypeArgumentVisitor(this);
  }
}
