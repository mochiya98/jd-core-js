/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { TypeArgument } from "../../../../model/javasyntax/type/TypeArgument.ts";
import type { TypeVisitor } from "../../../../model/javasyntax/type/TypeVisitor.ts";
import type { Types } from "../../../../model/javasyntax/type/Types.ts";
import { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class BaseTypeToTypeArgumentVisitor
  implements
    TypeVisitor<PrimitiveType, ObjectType, InnerObjectType, Types, GenericType>
{
  protected typeArgument: TypeArgument | null = null;

  public init(): void {
    this.typeArgument = null;
  }

  public getTypeArgument(): TypeArgument | null {
    return this.typeArgument;
  }

  public visitPrimitiveType(type: PrimitiveType): void {
    this.typeArgument = type;
  }

  public visitObjectType(type: ObjectType): void {
    this.typeArgument = type;
  }

  public visitInnerObjectType(type: InnerObjectType): void {
    this.typeArgument = type;
  }

  public visitGenericType(type: GenericType): void {
    this.typeArgument = type;
  }

  public visitTypes(types: Types): void {
    if (types === null || types === undefined) {
      throw javaError("NullPointerException");
    }

    if (types.isEmpty()) {
      this.typeArgument = WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;
    } else {
      const first = types.getFirst();
      if (first === null || first === undefined) {
        throw javaError("NullPointerException");
      }
      first.acceptTypeVisitor(this);
    }
  }
}
