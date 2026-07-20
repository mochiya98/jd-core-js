/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Annotation } from "./Annotation.ts";
import type { ElementValue } from "./ElementValue.ts";
import type { ElementValueVisitor } from "./ElementValueVisitor.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.ElementValueAnnotationValue. */
export class ElementValueAnnotationValue implements ElementValue {
  protected annotationValue: Annotation | null;

  public constructor(annotationValue: Annotation | null) {
    this.annotationValue = annotationValue;
  }

  public getAnnotationValue(): Annotation | null {
    return this.annotationValue;
  }

  public accept(visitor: ElementValueVisitor): void {
    visitor.visitElementValueAnnotationValue(this);
  }
}
