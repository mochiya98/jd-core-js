/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Reference } from "../reference/Reference.ts";
import type { Type } from "../type/Type.ts";
import type { BaseFieldDeclarator } from "./BaseFieldDeclarator.ts";
import { BaseMemberDeclaration } from "./BaseMemberDeclaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";

const identityHashes = new WeakMap<object, number>();
let nextIdentityHash = 1;

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function javaEquals(left: unknown, right: unknown): boolean {
  if (left === null || left === undefined) {
    return right === null || right === undefined;
  }

  if (typeof left === "object" || typeof left === "function") {
    const equals = (left as { equals?: unknown }).equals;

    if (typeof equals === "function") {
      return Boolean(equals.call(left, right));
    }
  }

  return left === right;
}

function javaRequiredEquals(left: unknown, right: unknown): boolean {
  if (left === null || left === undefined) {
    throw javaError("NullPointerException");
  }

  return javaEquals(left, right);
}

function javaHashCode(value: unknown): number {
  if (value === null || value === undefined) {
    return 0;
  }

  if (typeof value !== "object" && typeof value !== "function") {
    throw javaError("NullPointerException");
  }

  const hashCode = (value as { hashCode?: unknown }).hashCode;

  if (typeof hashCode === "function") {
    return Number(hashCode.call(value)) | 0;
  }

  const object = value as object;
  const existing = identityHashes.get(object);

  if (existing !== undefined) {
    return existing;
  }

  const assigned = nextIdentityHash | 0;
  nextIdentityHash = (nextIdentityHash + 1) | 0;
  identityHashes.set(object, assigned);
  return assigned;
}

function javaRequiredHashCode(value: unknown): number {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return javaHashCode(value);
}

export class FieldDeclaration extends BaseMemberDeclaration {
  protected annotationReferences: Reference | null = null;
  protected flags: number;
  protected type: Type | null;
  protected fieldDeclarators: BaseFieldDeclarator;

  public constructor(
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
  );
  public constructor(
    annotationReferences: Reference | null,
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
  );
  public constructor(
    annotationReferencesOrFlags: Reference | null | number,
    flagsOrType: number | Type | null,
    typeOrFieldDeclarators: Type | BaseFieldDeclarator | null,
    fieldDeclarators?: BaseFieldDeclarator,
  ) {
    super();

    if (arguments.length === 3) {
      this.flags = (annotationReferencesOrFlags as number) | 0;
      this.type = flagsOrType as Type | null;
      this.fieldDeclarators = typeOrFieldDeclarators as BaseFieldDeclarator;
    } else {
      this.annotationReferences = annotationReferencesOrFlags as Reference | null;
      this.flags = (flagsOrType as number) | 0;
      this.type = typeOrFieldDeclarators as Type | null;
      this.fieldDeclarators = fieldDeclarators as BaseFieldDeclarator;
    }

    if (this.fieldDeclarators === null || this.fieldDeclarators === undefined) {
      throw javaError("NullPointerException");
    }

    this.fieldDeclarators.setFieldDeclaration(this);
  }

  public getFlags(): number {
    return this.flags;
  }

  public setFlags(flags: number): void {
    this.flags = flags | 0;
  }

  public getAnnotationReferences(): Reference | null {
    return this.annotationReferences;
  }

  public getType(): Type | null {
    return this.type;
  }

  public setType(type: Type | null): void {
    this.type = type;
  }

  public getFieldDeclarators(): BaseFieldDeclarator {
    return this.fieldDeclarators;
  }

  public setFieldDeclarators(fieldDeclarators: BaseFieldDeclarator): void {
    this.fieldDeclarators = fieldDeclarators;
  }

  public equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }

    if (!(other instanceof FieldDeclaration)) {
      return false;
    }

    if (this.flags !== other.flags) {
      return false;
    }

    if (this.annotationReferences !== null) {
      if (!javaEquals(this.annotationReferences, other.annotationReferences)) {
        return false;
      }
    } else if (other.annotationReferences !== null) {
      return false;
    }

    if (!javaRequiredEquals(this.fieldDeclarators, other.fieldDeclarators)) {
      return false;
    }

    return javaRequiredEquals(this.type, other.type);
  }

  public hashCode(): number {
    let result = (327_494_460 + this.flags) | 0;
    result =
      (Math.imul(31, result) + javaHashCode(this.annotationReferences)) | 0;
    result =
      (Math.imul(31, result) + javaRequiredHashCode(this.type)) | 0;
    result =
      (Math.imul(31, result) +
        javaRequiredHashCode(this.fieldDeclarators)) |
      0;
    return result;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitFieldDeclaration(this);
  }

  public override toString(): string {
    return `FieldDeclaration{${this.type} ${this.fieldDeclarators}}`;
  }
}
