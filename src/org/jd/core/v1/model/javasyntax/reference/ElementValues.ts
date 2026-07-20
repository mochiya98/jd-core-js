/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseElementValue } from "./BaseElementValue.ts";
import type { ElementValue } from "./ElementValue.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class ElementValues
  extends DefaultList<ElementValue>
  implements BaseElementValue
{
  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<ElementValue>);
  public constructor(first?: number | Iterable<ElementValue> | null) {
    if (arguments.length === 0) {
      super();
      return;
    }

    if (typeof first === "number") {
      super(first);
      return;
    }

    if (first === null || first === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    super(first);
  }

  public accept(visitor: ReferenceVisitor): void {
    visitor.visitElementValues(this);
  }

  public override toString(): string {
    return `ElementValues{${super.toString()}}`;
  }
}
