/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Annotations } from "./Annotations.ts";
import type { Attribute } from "./Attribute.ts";

export class AttributeParameterAnnotations implements Attribute {
  protected parameterAnnotations: (Annotations | null)[] | null;

  public constructor(parameterAnnotations: (Annotations | null)[] | null) {
    this.parameterAnnotations = parameterAnnotations;
  }

  public getParameterAnnotations(): (Annotations | null)[] | null {
    return this.parameterAnnotations;
  }
}
