/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ElementValue } from "./ElementValue.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.ElementValuePair. */
export class ElementValuePair {
  protected elementName: string | null;
  protected elementValue: ElementValue | null;

  public constructor(
    elementName: string | null,
    elementValue: ElementValue | null,
  ) {
    this.elementName = elementName;
    this.elementValue = elementValue;
  }

  public getElementName(): string | null {
    return this.elementName;
  }

  public getElementValue<T extends ElementValue = ElementValue>(): T | null {
    return this.elementValue as T | null;
  }
}
