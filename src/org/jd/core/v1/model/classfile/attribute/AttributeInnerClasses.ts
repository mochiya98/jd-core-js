/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Attribute } from "./Attribute.ts";
import type { InnerClass } from "./InnerClass.ts";

export class AttributeInnerClasses implements Attribute {
  protected classes: (InnerClass | null)[] | null;

  public constructor(classes: (InnerClass | null)[] | null) {
    this.classes = classes;
  }

  public getInnerClasses(): (InnerClass | null)[] | null {
    return this.classes;
  }
}
