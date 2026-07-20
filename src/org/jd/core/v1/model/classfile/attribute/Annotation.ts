/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ElementValuePair } from "./ElementValuePair.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.Annotation. */
export class Annotation {
  protected descriptor: string | null;
  protected elementValuePairs: (ElementValuePair | null)[] | null;

  public constructor(
    descriptor: string | null,
    elementValuePairs: (ElementValuePair | null)[] | null,
  ) {
    this.descriptor = descriptor;
    this.elementValuePairs = elementValuePairs;
  }

  public getDescriptor(): string | null {
    return this.descriptor;
  }

  public getElementValuePairs(): (ElementValuePair | null)[] | null {
    return this.elementValuePairs;
  }
}
