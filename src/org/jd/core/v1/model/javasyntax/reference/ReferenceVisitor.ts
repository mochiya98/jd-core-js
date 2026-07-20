/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Reference } from "./Reference.ts";

export interface ReferenceVisitor<
  AnnotationElementValueValue extends Reference = Reference,
  AnnotationReferenceValue extends Reference = Reference,
  AnnotationReferencesValue extends Reference = Reference,
  ElementValueArrayInitializerElementValueValue extends Reference = Reference,
  ElementValuesValue extends Reference = Reference,
  ElementValuePairValue extends Reference = Reference,
  ElementValuePairsValue extends Reference = Reference,
  ExpressionElementValueValue extends Reference = Reference,
  InnerObjectReferenceValue extends Reference = Reference,
  ObjectReferenceValue extends Reference = Reference,
> {
  visitAnnotationElementValue(reference: AnnotationElementValueValue): void;
  visitAnnotationReference(reference: AnnotationReferenceValue): void;
  visitAnnotationReferences(references: AnnotationReferencesValue): void;
  visitElementValueArrayInitializerElementValue(reference: ElementValueArrayInitializerElementValueValue): void;
  visitElementValues(references: ElementValuesValue): void;
  visitElementValuePair(reference: ElementValuePairValue): void;
  visitElementValuePairs(references: ElementValuePairsValue): void;
  visitExpressionElementValue(reference: ExpressionElementValueValue): void;
  visitInnerObjectReference(reference: InnerObjectReferenceValue): void;
  visitObjectReference(reference: ObjectReferenceValue): void;
}
