/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseTypeParameter } from "./BaseTypeParameter.ts";
import { TypeParameter } from "./TypeParameter.ts";
import type { TypeParameterVisitor } from "./TypeParameterVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireTypeParameter(value: TypeParameter | null | undefined): TypeParameter {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

export class TypeParameters
  extends DefaultList<TypeParameter>
  implements BaseTypeParameter<TypeParameter>
{
  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<TypeParameter>);
  public constructor(type: TypeParameter, ...types: TypeParameter[]);
  public constructor(
    first?: number | Iterable<TypeParameter> | TypeParameter | null,
    ...types: TypeParameter[]
  ) {
    if (arguments.length === 0) {
      super();
      return;
    }

    if (typeof first === "number") {
      super(first);
      return;
    }

    if (first instanceof TypeParameter) {
      super(types.length + 1);
      this.add(first);

      for (const type of types) {
        this.add(type);
      }
      return;
    }

    if (first === null || first === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    super(first);
  }

  public accept(visitor: TypeParameterVisitor): void {
    visitor.visitTypeParameters(this);
  }

  public override toString(): string {
    let text = String(requireTypeParameter(this.get(0)).toString());

    for (let index = 1; index < this.size(); index++) {
      text += ` & ${String(requireTypeParameter(this.get(index)).toString())}`;
    }

    return text;
  }
}
