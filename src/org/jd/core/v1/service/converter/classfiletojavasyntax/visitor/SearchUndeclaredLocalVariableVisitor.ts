/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import type { DoWhileStatement } from "../../../../model/javasyntax/statement/DoWhileStatement.ts";
import type { ForEachStatement } from "../../../../model/javasyntax/statement/ForEachStatement.ts";
import type { ForStatement } from "../../../../model/javasyntax/statement/ForStatement.ts";
import type { IfElseStatement } from "../../../../model/javasyntax/statement/IfElseStatement.ts";
import type { IfStatement } from "../../../../model/javasyntax/statement/IfStatement.ts";
import type { LambdaExpressionStatement } from "../../../../model/javasyntax/statement/LambdaExpressionStatement.ts";
import type { SwitchStatement } from "../../../../model/javasyntax/statement/SwitchStatement.ts";
import type { SynchronizedStatement } from "../../../../model/javasyntax/statement/SynchronizedStatement.ts";
import type { TryStatement } from "../../../../model/javasyntax/statement/TryStatement.ts";
import type { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireValue<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

function castReferenceExpression(
  expression: Expression | null | undefined,
): ClassFileLocalVariableReferenceExpression | null | undefined {
  if (expression === null || expression === undefined) {
    return expression;
  }

  if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }

  return expression;
}

export class SearchUndeclaredLocalVariableVisitor extends AbstractJavaSyntaxVisitor {
  protected variables = new Set<AbstractLocalVariable>();

  public init(): void {
    this.variables.clear();
  }

  public getVariables(): Set<AbstractLocalVariable> {
    return this.variables;
  }

  public override visitBinaryOperatorExpression(
    expression: BinaryOperatorExpression,
  ): void {
    if (
      requireValue(expression.getLeftExpression()).isLocalVariableReferenceExpression() &&
      requireValue(expression.getOperator()) === "="
    ) {
      const referenceExpression = requireValue(
        castReferenceExpression(expression.getLeftExpression()),
      );
      const localVariable = requireValue(referenceExpression.getLocalVariable());

      if (!localVariable.isDeclared()) {
        this.variables.add(localVariable);
      }
    }

    requireValue(expression.getLeftExpression()).accept(this);
    requireValue(expression.getRightExpression()).accept(this);
  }

  public override visitDoWhileStatement(statement: DoWhileStatement): void {
    this.safeAccept(statement.getCondition());
  }

  public override visitForEachStatement(statement: ForEachStatement): void {
    requireValue(statement.getExpression()).accept(this);
  }

  public override visitForStatement(statement: ForStatement): void {
    this.safeAccept(statement.getDeclaration());
    this.safeAccept(statement.getInit());
    this.safeAccept(statement.getCondition());
    this.safeAccept(statement.getUpdate());
  }

  public override visitIfStatement(statement: IfStatement): void {
    requireValue(statement.getCondition()).accept(this);
  }

  public override visitIfElseStatement(statement: IfElseStatement): void {
    requireValue(statement.getCondition()).accept(this);
  }

  public override visitLambdaExpressionStatement(
    statement: LambdaExpressionStatement,
  ): void {
    requireValue(statement.getExpression()).accept(this);
  }

  public override visitSwitchStatement(statement: SwitchStatement): void {
    requireValue(statement.getCondition()).accept(this);
  }

  public override visitSynchronizedStatement(
    statement: SynchronizedStatement,
  ): void {
    requireValue(statement.getMonitor()).accept(this);
  }

  public override visitTryStatement(_statement: TryStatement): void {}

  public override visitWhileStatement(statement: WhileStatement): void {
    requireValue(statement.getCondition()).accept(this);
  }
}
