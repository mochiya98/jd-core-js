/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ElementValue } from "./ElementValue.ts";
import type { ElementValueVisitor } from "./ElementValueVisitor.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.ElementValueArrayValue. */
export class ElementValueArrayValue implements ElementValue {
  protected values: (ElementValue | null)[] | null;

  public constructor(values: (ElementValue | null)[] | null) {
    this.values = values;
  }

  public getValues(): (ElementValue | null)[] | null {
    return this.values;
  }

  public accept(visitor: ElementValueVisitor): void {
    visitor.visitElementValueArrayValue(this);
  }
}
