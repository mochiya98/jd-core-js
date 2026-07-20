/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import type { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { LocalVariableMaker } from "../util/LocalVariableMaker.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function isStatement(value: unknown): value is Statement {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) {
    return false;
  }
  const candidate = value as Partial<Record<keyof Statement, unknown>>;
  return (
    typeof candidate.accept === "function" &&
    typeof candidate.isStatements === "function" &&
    typeof candidate.getExpression === "function"
  );
}

function castStatement(value: unknown): Statement {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  if (!isStatement(value)) {
    throw javaError("ClassCastException");
  }
  return value;
}

function castLocalReference(
  expression: Expression,
): ClassFileLocalVariableReferenceExpression {
  if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }
  return expression;
}

export class RemoveBinaryOpReturnStatementsVisitor extends AbstractJavaSyntaxVisitor {
  protected localVariableMaker: LocalVariableMaker;

  public constructor(localVariableMaker: LocalVariableMaker) {
    super();
    this.localVariableMaker = localVariableMaker;
  }

  public override visitStatements(statements: Statements): void {
    if (statements.size() > 1) {
      const lastStatement = castStatement(statements.getLast());

      if (
        lastStatement.isReturnExpressionStatement() &&
        requireJavaReference(lastStatement.getExpression()).isLocalVariableReferenceExpression()
      ) {
        const lvr1 = castLocalReference(lastStatement.getExpression());

        if (lvr1.getName() == null) {
          const statement = castStatement(statements.get(statements.size() - 2));

          if (requireJavaReference(statement.getExpression()).isBinaryOperatorExpression()) {
            const boe = statement.getExpression();
            const leftExpression = requireJavaReference(boe.getLeftExpression());

            if (leftExpression.isLocalVariableReferenceExpression()) {
              const lvr2 = castLocalReference(leftExpression);
              const localVariable = requireJavaReference(lvr1.getLocalVariable());

              if (
                localVariable === lvr2.getLocalVariable() &&
                requireJavaReference(localVariable.getReferences()).size() === 2
              ) {
                if (!(lastStatement instanceof ReturnExpressionStatement)) {
                  throw javaError("ClassCastException");
                }
                const res = lastStatement;

                statements.remove(statements.size() - 2);
                res.setExpression(boe.getRightExpression());

                const expressionLineNumber = requireJavaReference(
                  boe.getRightExpression(),
                ).getLineNumber();
                if (res.getLineNumber() > expressionLineNumber) {
                  res.setLineNumber(expressionLineNumber);
                }

                requireJavaReference(this.localVariableMaker).removeLocalVariable(
                  localVariable,
                );
              }
            }
          }
        }
      }
    }

    super.visitStatements(statements);
  }

  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}
