/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseLocalVariableDeclarator } from "./BaseLocalVariableDeclarator.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { LocalVariableDeclarator } from "./LocalVariableDeclarator.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class LocalVariableDeclarators
  extends DefaultList<LocalVariableDeclarator>
  implements BaseLocalVariableDeclarator
{
  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<LocalVariableDeclarator>);
  public constructor(
    capacityOrCollection?: number | Iterable<LocalVariableDeclarator> | null,
  ) {
    if (arguments.length === 0) {
      super();
      return;
    }

    if (typeof capacityOrCollection === "number") {
      super(capacityOrCollection);
      return;
    }

    if (capacityOrCollection === null || capacityOrCollection === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    super(capacityOrCollection);
  }

  public getLineNumber(): number {
    if (this.isEmpty()) {
      return 0;
    }

    const first = this.get(0);

    if (first === null || first === undefined) {
      throw javaError("NullPointerException");
    }

    return first.getLineNumber();
  }

  public accept(visitor: DeclarationVisitor): void {
    visitor.visitLocalVariableDeclarators(this);
  }
}
