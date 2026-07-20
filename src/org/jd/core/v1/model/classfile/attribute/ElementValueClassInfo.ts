/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ElementValue } from "./ElementValue.ts";
import type { ElementValueVisitor } from "./ElementValueVisitor.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.ElementValueClassInfo. */
export class ElementValueClassInfo implements ElementValue {
  protected classInfo: string | null;

  public constructor(classInfo: string | null) {
    this.classInfo = classInfo;
  }

  public getClassInfo(): string | null {
    return this.classInfo;
  }

  public accept(visitor: ElementValueVisitor): void {
    visitor.visitElementValueClassInfo(this);
  }
}
