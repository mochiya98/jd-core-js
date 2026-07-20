/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Annotation } from "./Annotation.ts";
import type { Attribute } from "./Attribute.ts";

export class Annotations implements Attribute {
  protected annotations: (Annotation | null)[] | null;

  public constructor(annotations: (Annotation | null)[] | null) {
    this.annotations = annotations;
  }

  public getAnnotations(): (Annotation | null)[] | null {
    return this.annotations;
  }
}
