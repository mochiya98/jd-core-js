/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { TypeArgument } from "../../../../model/javasyntax/type/TypeArgument.ts";
import { TypeParameter } from "../../../../model/javasyntax/type/TypeParameter.ts";
import type { TypeParameterVisitor } from "../../../../model/javasyntax/type/TypeParameterVisitor.ts";
import { TypeParameters } from "../../../../model/javasyntax/type/TypeParameters.ts";
import { TypeParameterWithTypeBounds } from "../../../../model/javasyntax/type/TypeParameterWithTypeBounds.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class PopulateBindingsWithTypeParameterVisitor
  implements
    TypeParameterVisitor<
      TypeParameter,
      TypeParameterWithTypeBounds,
      TypeParameters
    >
{
  protected bindings: Map<string | null, TypeArgument | null> | null = null;
  protected typeBounds: Map<string | null, BaseType | null> | null = null;

  public init(
    bindings: Map<string | null, TypeArgument | null>,
    typeBounds: Map<string | null, BaseType | null>,
  ): void {
    this.bindings = bindings;
    this.typeBounds = typeBounds;
  }

  public visitTypeParameter(parameter: TypeParameter): void {
    if (parameter === null || parameter === undefined) {
      throw javaError("NullPointerException");
    }
    const identifier = parameter.getIdentifier();
    if (this.bindings === null || this.bindings === undefined) {
      throw javaError("NullPointerException");
    }

    this.bindings.set(identifier, null);
  }

  public visitTypeParameterWithTypeBounds(
    parameter: TypeParameterWithTypeBounds,
  ): void {
    if (parameter === null || parameter === undefined) {
      throw javaError("NullPointerException");
    }
    const bindingIdentifier = parameter.getIdentifier();
    if (this.bindings === null || this.bindings === undefined) {
      throw javaError("NullPointerException");
    }
    this.bindings.set(bindingIdentifier, null);

    const boundIdentifier = parameter.getIdentifier();
    const bounds = parameter.getTypeBounds();
    if (this.typeBounds === null || this.typeBounds === undefined) {
      throw javaError("NullPointerException");
    }
    this.typeBounds.set(boundIdentifier, bounds);
  }

  public visitTypeParameters(parameters: TypeParameters): void {
    if (parameters === null || parameters === undefined) {
      throw javaError("NullPointerException");
    }

    for (const parameter of parameters) {
      if (parameter === null || parameter === undefined) {
        throw javaError("NullPointerException");
      }
      parameter.accept(this);
    }
  }
}
