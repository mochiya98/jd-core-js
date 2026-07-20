/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BaseFieldDeclarator } from "./BaseFieldDeclarator.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { FieldDeclaration } from "./FieldDeclaration.ts";
import type { VariableInitializer } from "./VariableInitializer.ts";

const identityHashes = new WeakMap<object, number>();
let nextIdentityHash = 1;

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function javaStringHashCode(value: string | null): number {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  let hash = 0;

  for (let index = 0; index < value.length; index++) {
    hash = (Math.imul(31, hash) + value.charCodeAt(index)) | 0;
  }

  return hash;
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

export class FieldDeclarator extends BaseFieldDeclarator<
  FieldDeclarator,
  FieldDeclaration
> {
  protected fieldDeclaration: FieldDeclaration | null = null;
  protected name: string | null;
  protected dimension = 0;
  protected variableInitializer: VariableInitializer | null = null;

  public constructor(name: string | null);
  public constructor(
    name: string | null,
    variableInitializer: VariableInitializer | null,
  );
  public constructor(
    name: string | null,
    dimension: number,
    variableInitializer: VariableInitializer | null,
  );
  public constructor(
    name: string | null,
    dimensionOrVariableInitializer?: number | VariableInitializer | null,
    variableInitializer?: VariableInitializer | null,
  ) {
    super();
    this.name = name;

    if (typeof dimensionOrVariableInitializer === "number") {
      this.dimension = dimensionOrVariableInitializer | 0;
      this.variableInitializer = variableInitializer ?? null;
    } else if (arguments.length >= 2) {
      this.variableInitializer = dimensionOrVariableInitializer ?? null;
    }
  }

  public override setFieldDeclaration(fieldDeclaration: FieldDeclaration): void {
    this.fieldDeclaration = fieldDeclaration;
  }

  public getFieldDeclaration(): FieldDeclaration | null {
    return this.fieldDeclaration;
  }

  public getName(): string | null {
    return this.name;
  }

  public getDimension(): number {
    return this.dimension;
  }

  public getVariableInitializer(): VariableInitializer | null {
    return this.variableInitializer;
  }

  public setVariableInitializer(
    variableInitializer: VariableInitializer | null,
  ): void {
    this.variableInitializer = variableInitializer;
  }

  public equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }

    if (!(other instanceof FieldDeclarator)) {
      return false;
    }

    if (this.dimension !== other.dimension) {
      return false;
    }

    if (this.name === null || this.name === undefined) {
      throw javaError("NullPointerException");
    }

    if (this.name !== other.name) {
      return false;
    }

    if (this.variableInitializer !== null) {
      return javaEquals(this.variableInitializer, other.variableInitializer);
    }

    return other.variableInitializer === null;
  }

  public hashCode(): number {
    let result = (544_278_669 + javaStringHashCode(this.name)) | 0;
    result = (Math.imul(31, result) + this.dimension) | 0;
    result =
      (Math.imul(31, result) + javaHashCode(this.variableInitializer)) | 0;
    return result;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitFieldDeclarator(this);
  }

  public override toString(): string {
    return `FieldDeclarator{${this.name}}`;
  }
}
