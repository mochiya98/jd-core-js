/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import { DiamondTypeArgument } from "../../../../model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { TypeArgument } from "../../../../model/javasyntax/type/TypeArgument.ts";
import type { TypeArgumentVisitor } from "../../../../model/javasyntax/type/TypeArgumentVisitor.ts";
import { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../../../model/javasyntax/type/TypeParameter.ts";
import type { TypeParameterVisitor } from "../../../../model/javasyntax/type/TypeParameterVisitor.ts";
import { TypeParameters } from "../../../../model/javasyntax/type/TypeParameters.ts";
import { TypeParameterWithTypeBounds } from "../../../../model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function isTypeArgument(value: BaseTypeArgument): value is TypeArgument {
  return (
    value instanceof PrimitiveType ||
    value instanceof ObjectType ||
    value instanceof GenericType ||
    value instanceof DiamondTypeArgument ||
    value instanceof WildcardExtendsTypeArgument ||
    value instanceof WildcardSuperTypeArgument ||
    value instanceof WildcardTypeArgument
  );
}

function requireBaseTypeArgument(value: unknown): BaseTypeArgument {
  if (value instanceof TypeArguments || (value !== null && isTypeArgument(value as BaseTypeArgument))) {
    return value as BaseTypeArgument;
  }

  throw javaError("ClassCastException");
}

export class BindTypeParametersToNonWildcardTypeArgumentsVisitor
  implements
    TypeParameterVisitor<
      TypeParameter,
      TypeParameterWithTypeBounds,
      TypeParameters
    >,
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
  protected bindings: Map<string | null, TypeArgument | null> | null = null;
  protected result: BaseTypeArgument | null = null;

  public init(bindings: Map<string | null, TypeArgument | null>): void {
    this.bindings = bindings;
    this.result = null;
  }

  public getTypeArgument(): BaseTypeArgument | null {
    return this.result;
  }

  public visitTypeParameter(parameter: TypeParameter): void {
    if (parameter === null || parameter === undefined) {
      throw javaError("NullPointerException");
    }

    const identifier = parameter.getIdentifier();
    if (this.bindings === null || this.bindings === undefined) {
      throw javaError("NullPointerException");
    }

    const binding = this.bindings.get(identifier);
    this.result = binding === null || binding === undefined
      ? null
      : requireBaseTypeArgument(binding);

    if (this.result !== null) {
      this.result.acceptTypeArgumentVisitor(this);
    }
  }

  public visitTypeParameterWithTypeBounds(
    parameter: TypeParameterWithTypeBounds,
  ): void {
    if (parameter === null || parameter === undefined) {
      throw javaError("NullPointerException");
    }

    const identifier = parameter.getIdentifier();
    if (this.bindings === null || this.bindings === undefined) {
      throw javaError("NullPointerException");
    }

    const binding = this.bindings.get(identifier);
    this.result = binding === null || binding === undefined
      ? null
      : requireBaseTypeArgument(binding);

    if (this.result !== null) {
      this.result.acceptTypeArgumentVisitor(this);
    }
  }

  public visitTypeParameters(parameters: TypeParameters): void {
    if (parameters === null || parameters === undefined) {
      throw javaError("NullPointerException");
    }

    const argumentsList = new TypeArguments(parameters.size());

    for (const parameter of parameters) {
      if (parameter === null || parameter === undefined) {
        throw javaError("NullPointerException");
      }

      parameter.accept(this);

      if (this.result === null) {
        return;
      }
      if (!isTypeArgument(this.result)) {
        throw javaError("ClassCastException");
      }

      argumentsList.add(this.result);
    }

    this.result = argumentsList;
  }

  public visitWildcardExtendsTypeArgument(
    argument: WildcardExtendsTypeArgument,
  ): void {
    if (argument === null || argument === undefined) {
      throw javaError("NullPointerException");
    }
    this.result = argument.getType();
  }

  public visitWildcardSuperTypeArgument(
    argument: WildcardSuperTypeArgument,
  ): void {
    if (argument === null || argument === undefined) {
      throw javaError("NullPointerException");
    }
    this.result = argument.getType();
  }

  public visitDiamondTypeArgument(_argument: DiamondTypeArgument): void {
    this.result = null;
  }

  public visitWildcardTypeArgument(_argument: WildcardTypeArgument): void {
    this.result = null;
  }

  public visitTypeArguments(_arguments: TypeArguments): void {}

  public visitPrimitiveType(_type: PrimitiveType): void {}

  public visitObjectType(_type: ObjectType): void {}

  public visitInnerObjectType(_type: InnerObjectType): void {}

  public visitGenericType(_type: GenericType): void {}

}
