/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseFieldDeclarator } from "./BaseFieldDeclarator.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { FieldDeclaration } from "./FieldDeclaration.ts";
import { FieldDeclarator } from "./FieldDeclarator.ts";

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

export class FieldDeclarators
  extends DefaultList<FieldDeclarator>
  implements BaseFieldDeclarator
{
  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<FieldDeclarator>);
  public constructor(
    declarator: FieldDeclarator,
    ...declarators: FieldDeclarator[]
  );
  public constructor(
    first?: number | Iterable<FieldDeclarator> | FieldDeclarator | null,
    ...declarators: FieldDeclarator[]
  ) {
    if (arguments.length === 0) {
      super();
      return;
    }

    if (typeof first === "number") {
      super(first);
      return;
    }

    if (arguments.length > 1) {
      super(first as FieldDeclarator, ...declarators);
      return;
    }

    if (first === null || first === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    if (first instanceof FieldDeclarator) {
      super(1);
      this.add(first);
      return;
    }

    super(first);
  }

  public setFieldDeclaration(fieldDeclaration: FieldDeclaration): void {
    for (const fieldDeclarator of this) {
      if (fieldDeclarator === null || fieldDeclarator === undefined) {
        throw javaError("NullPointerException");
      }

      fieldDeclarator.setFieldDeclaration(fieldDeclaration);
    }
  }

  public override equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }

    if (!(other instanceof DefaultList)) {
      return false;
    }

    if (this.size() !== other.size()) {
      return false;
    }

    for (let index = 0; index < this.size(); index++) {
      if (!javaEquals(this.get(index), other.get(index))) {
        return false;
      }
    }

    return true;
  }

  public hashCode(): number {
    let result = 1;

    for (const fieldDeclarator of this) {
      result =
        (Math.imul(31, result) + javaHashCode(fieldDeclarator)) | 0;
    }

    return result;
  }

  public accept(visitor: DeclarationVisitor): void {
    visitor.visitFieldDeclarators(this);
  }
}
