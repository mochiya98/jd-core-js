/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseFormalParameter } from "./BaseFormalParameter.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import { FormalParameter } from "./FormalParameter.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class FormalParameters
  extends DefaultList<FormalParameter>
  implements BaseFormalParameter<FormalParameter>
{
  public constructor();
  public constructor(collection: Iterable<FormalParameter>);
  public constructor(
    parameter: FormalParameter,
    ...parameters: FormalParameter[]
  );
  public constructor(
    first?: Iterable<FormalParameter> | FormalParameter | null,
    ...parameters: FormalParameter[]
  ) {
    if (arguments.length === 0) {
      super();
      return;
    }

    if (arguments.length > 1) {
      super(first as FormalParameter, ...parameters);
      return;
    }

    if (first === null || first === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    if (first instanceof FormalParameter) {
      super(1);
      this.add(first);
      return;
    }

    super(first);
  }

  public accept(visitor: DeclarationVisitor): void {
    visitor.visitFormalParameters(this);
  }
}
