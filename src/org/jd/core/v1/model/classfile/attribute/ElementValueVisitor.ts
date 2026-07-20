/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ElementValue } from "./ElementValue.ts";

export interface ElementValueVisitor<
  PrimitiveType extends ElementValue = ElementValue,
  ClassInfo extends ElementValue = ElementValue,
  AnnotationValue extends ElementValue = ElementValue,
  EnumConstValue extends ElementValue = ElementValue,
  ArrayValue extends ElementValue = ElementValue,
> {
  visitElementValuePrimitiveType(elementValue: PrimitiveType): void;
  visitElementValueClassInfo(elementValue: ClassInfo): void;
  visitElementValueAnnotationValue(elementValue: AnnotationValue): void;
  visitElementValueEnumConstValue(elementValue: EnumConstValue): void;
  visitElementValueArrayValue(elementValue: ArrayValue): void;
}
