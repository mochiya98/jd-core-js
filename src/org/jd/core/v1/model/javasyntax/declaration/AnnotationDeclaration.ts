/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Reference } from "../reference/Reference.ts";
import type { BaseFieldDeclarator } from "./BaseFieldDeclarator.ts";
import type { BodyDeclaration } from "./BodyDeclaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import { TypeDeclaration } from "./TypeDeclaration.ts";

export class AnnotationDeclaration extends TypeDeclaration {
  protected annotationDeclarators: BaseFieldDeclarator | null;

  public constructor(
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    annotationDeclarators: BaseFieldDeclarator | null,
    bodyDeclaration: BodyDeclaration | null,
  ) {
    super(annotationReferences, flags, internalName, name, bodyDeclaration);
    this.annotationDeclarators = annotationDeclarators;
  }

  public getAnnotationDeclarators(): BaseFieldDeclarator | null {
    return this.annotationDeclarators;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitAnnotationDeclaration(this);
  }

  public override toString(): string {
    return `AnnotationDeclaration{${String(this.internalTypeName)}}`;
  }
}
