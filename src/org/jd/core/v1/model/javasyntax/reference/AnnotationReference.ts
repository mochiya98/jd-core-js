/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ObjectType } from "../type/ObjectType.ts";
import type { BaseAnnotationReference } from "./BaseAnnotationReference.ts";
import { BaseElementValuePair } from "./BaseElementValuePair.ts";
import type { ElementValue } from "./ElementValue.ts";
import { ElementValuePairs } from "./ElementValuePairs.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";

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

export class AnnotationReference implements BaseAnnotationReference {
  protected static readonly copyConstructorToken: unique symbol = Symbol(
    "AnnotationReference.copyConstructor",
  );

  protected type: ObjectType | null;
  protected elementValue: ElementValue | null = null;
  protected elementValuePairs: BaseElementValuePair | null = null;

  public constructor(type: ObjectType | null);
  public constructor(type: ObjectType | null, elementValue: ElementValue | null);
  public constructor(
    type: ObjectType | null,
    elementValuePairs: BaseElementValuePair | null,
  );
  public constructor(
    type: ObjectType | null,
    elementValue: ElementValue | null,
    elementValuePairs: BaseElementValuePair | null,
    token: typeof AnnotationReference.copyConstructorToken,
  );
  public constructor(
    type: ObjectType | null,
    elementValueOrPairs?: ElementValue | BaseElementValuePair | null,
    elementValuePairs?: BaseElementValuePair | null,
    _token?: typeof AnnotationReference.copyConstructorToken,
  ) {
    this.type = type;

    if (arguments.length === 4) {
      this.elementValue = elementValueOrPairs as ElementValue | null;
      this.elementValuePairs = elementValuePairs ?? null;
    } else if (arguments.length === 2) {
      if (
        elementValueOrPairs instanceof BaseElementValuePair ||
        elementValueOrPairs instanceof ElementValuePairs
      ) {
        this.elementValuePairs = elementValueOrPairs;
      } else {
        this.elementValue = elementValueOrPairs as ElementValue | null;
      }
    }
  }

  public getType(): ObjectType | null {
    return this.type;
  }

  public getElementValue(): ElementValue | null {
    return this.elementValue;
  }

  public getElementValuePairs(): BaseElementValuePair | null {
    return this.elementValuePairs;
  }

  public equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }

    if (!(other instanceof AnnotationReference)) {
      return false;
    }

    if (this.elementValue !== null) {
      if (!javaEquals(this.elementValue, other.elementValue)) {
        return false;
      }
    } else if (other.elementValue !== null) {
      return false;
    }

    if (this.elementValuePairs !== null) {
      if (!javaEquals(this.elementValuePairs, other.elementValuePairs)) {
        return false;
      }
    } else if (other.elementValuePairs !== null) {
      return false;
    }

    return javaRequiredEquals(this.type, other.type);
  }

  public hashCode(): number {
    let result = (970_748_295 + javaRequiredHashCode(this.type)) | 0;
    result =
      (Math.imul(31, result) + javaHashCode(this.elementValue)) | 0;
    result =
      (Math.imul(31, result) + javaHashCode(this.elementValuePairs)) | 0;
    return result;
  }

  public accept(visitor: ReferenceVisitor): void {
    visitor.visitAnnotationReference(this);
  }
}
