/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Reference } from "./Reference.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";

export abstract class AbstractNopReferenceVisitor implements ReferenceVisitor {
  public visitAnnotationElementValue(_reference: Reference): void {}
  public visitAnnotationReference(_reference: Reference): void {}
  public visitAnnotationReferences(_references: Reference): void {}
  public visitElementValueArrayInitializerElementValue(_reference: Reference): void {}
  public visitElementValues(_references: Reference): void {}
  public visitElementValuePair(_reference: Reference): void {}
  public visitElementValuePairs(_references: Reference): void {}
  public visitExpressionElementValue(_reference: Reference): void {}
  public visitInnerObjectReference(_reference: Reference): void {}
  public visitObjectReference(_reference: Reference): void {}
}
