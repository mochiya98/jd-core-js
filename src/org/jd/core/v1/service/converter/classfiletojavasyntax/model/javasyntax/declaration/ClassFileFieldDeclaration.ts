/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseFieldDeclarator } from "../../../../../../model/javasyntax/declaration/BaseFieldDeclarator.ts";
import { FieldDeclaration } from "../../../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { BaseAnnotationReference } from "../../../../../../model/javasyntax/reference/BaseAnnotationReference.ts";
import type { Type } from "../../../../../../model/javasyntax/type/Type.ts";
import type { ClassFileMemberDeclaration } from "./ClassFileMemberDeclaration.ts";

export class ClassFileFieldDeclaration
  extends FieldDeclaration
  implements ClassFileMemberDeclaration
{
  protected firstLineNumber = 0;

  public constructor(
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
  );
  public constructor(
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
    firstLineNumber: number,
  );
  public constructor(
    annotationReferences: BaseAnnotationReference | null,
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
  );
  public constructor(
    annotationReferences: BaseAnnotationReference | null,
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
    firstLineNumber: number,
  );
  public constructor(
    annotationReferencesOrFlags: BaseAnnotationReference | null | number,
    flagsOrType: number | Type | null,
    typeOrFieldDeclarators: Type | BaseFieldDeclarator | null,
    fieldDeclaratorsOrFirstLineNumber?: BaseFieldDeclarator | number,
    firstLineNumber?: number,
  ) {
    if (typeof annotationReferencesOrFlags === "number") {
      super(
        null,
        annotationReferencesOrFlags,
        flagsOrType as Type | null,
        typeOrFieldDeclarators as BaseFieldDeclarator,
      );

      if (arguments.length === 4) {
        this.firstLineNumber =
          (fieldDeclaratorsOrFirstLineNumber as number) | 0;
      }
    } else {
      super(
        annotationReferencesOrFlags,
        flagsOrType as number,
        typeOrFieldDeclarators as Type | null,
        fieldDeclaratorsOrFirstLineNumber as BaseFieldDeclarator,
      );

      if (arguments.length === 5) {
        this.firstLineNumber = (firstLineNumber as number) | 0;
      }
    }
  }

  public getFirstLineNumber(): number {
    return this.firstLineNumber;
  }

  public setFirstLineNumber(firstLineNumber: number): void {
    this.firstLineNumber = firstLineNumber | 0;
  }

  public override equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }

    if (!(other instanceof ClassFileFieldDeclaration)) {
      return false;
    }

    if (!super.equals(other)) {
      return false;
    }

    return this.firstLineNumber === other.firstLineNumber;
  }

  public override hashCode(): number {
    let result = (65_247_265 + super.hashCode()) | 0;
    result = (Math.imul(31, result) + this.firstLineNumber) | 0;
    return result;
  }

  public override toString(): string {
    return `ClassFileFieldDeclaration{${String(this.type)} ${String(this.fieldDeclarators)}, firstLineNumber=${this.firstLineNumber}}`;
  }
}
