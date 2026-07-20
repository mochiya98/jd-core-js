/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Expression } from "../expression/Expression.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import { VariableInitializer } from "./VariableInitializer.ts";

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

export class ExpressionVariableInitializer extends VariableInitializer<Expression> {
  protected expression: Expression;

  public constructor(expression: Expression) {
    super();
    this.expression = expression;
  }

  public override getExpression(): Expression {
    return this.expression;
  }

  public override getLineNumber(): number {
    if (this.expression === null || this.expression === undefined) {
      throw javaError("NullPointerException");
    }

    return this.expression.getLineNumber();
  }

  public setExpression(expression: Expression): void {
    this.expression = expression;
  }

  public equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }

    if (!(other instanceof ExpressionVariableInitializer)) {
      return false;
    }

    return javaEquals(this.expression, other.expression);
  }

  public hashCode(): number {
    return (25_107_399 + javaHashCode(this.expression)) | 0;
  }

  public override isExpressionVariableInitializer(): boolean {
    return true;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitExpressionVariableInitializer(this);
  }
}
