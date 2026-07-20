/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { TypeVisitor } from "../../../../model/javasyntax/type/TypeVisitor.ts";
import type { Types } from "../../../../model/javasyntax/type/Types.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class GetTypeArgumentVisitor
  implements
    TypeVisitor<PrimitiveType, ObjectType, InnerObjectType, Types, GenericType>
{
  protected typeArguments: BaseTypeArgument | null = null;

  public init(): void {
    this.typeArguments = null;
  }

  public getTypeArguments(): BaseTypeArgument | null {
    return this.typeArguments;
  }

  public visitObjectType(type: ObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    this.typeArguments = type.getTypeArguments();
  }

  public visitInnerObjectType(type: InnerObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    this.typeArguments = type.getTypeArguments();
  }

  public visitPrimitiveType(_type: PrimitiveType): void {
    this.typeArguments = null;
  }

  public visitGenericType(_type: GenericType): void {
    this.typeArguments = null;
  }

  public visitTypes(_types: Types): void {
    this.typeArguments = null;
  }
}
