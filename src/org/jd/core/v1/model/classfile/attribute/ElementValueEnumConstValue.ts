/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ElementValue } from "./ElementValue.ts";
import type { ElementValueVisitor } from "./ElementValueVisitor.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.ElementValueEnumConstValue. */
export class ElementValueEnumConstValue implements ElementValue {
  protected descriptor: string | null;
  protected constName: string | null;

  public constructor(descriptor: string | null, constName: string | null) {
    this.descriptor = descriptor;
    this.constName = constName;
  }

  public getDescriptor(): string | null {
    return this.descriptor;
  }

  public getConstName(): string | null {
    return this.constName;
  }

  public accept(visitor: ElementValueVisitor): void {
    visitor.visitElementValueEnumConstValue(this);
  }
}
