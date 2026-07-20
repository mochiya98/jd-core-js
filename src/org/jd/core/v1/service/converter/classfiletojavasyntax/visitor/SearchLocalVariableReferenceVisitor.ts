/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function castReferenceExpression(
  expression: LocalVariableReferenceExpression | null | undefined,
): ClassFileLocalVariableReferenceExpression | null | undefined {
  if (expression === null || expression === undefined) {
    return expression;
  }

  if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function requireValue<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

export class SearchLocalVariableReferenceVisitor extends AbstractJavaSyntaxVisitor {
  protected index = 0;
  protected found = false;

  public init(index: number): void {
    this.index = index | 0;
    this.found = false;
  }

  public containsReference(): boolean {
    return this.found;
  }

  public override visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpression,
  ): void {
    if (this.index < 0) {
      this.found = true;
      return;
    }

    const referenceExpression = castReferenceExpression(expression);
    const localVariable: AbstractLocalVariable = requireValue(
      requireValue(referenceExpression).getLocalVariable(),
    );
    const matches = localVariable.getIndex() === this.index;

    this.found = this.found || matches;
  }
}
