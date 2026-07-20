/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Attribute } from "./Attribute.ts";
import type { ElementValue } from "./ElementValue.ts";

export class AttributeAnnotationDefault implements Attribute {
  protected defaultValue: ElementValue | null;

  public constructor(defaultValue: ElementValue | null) {
    this.defaultValue = defaultValue;
  }

  public getDefaultValue(): ElementValue | null {
    return this.defaultValue;
  }
}
