/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { SynchronizedStatement } from "../../../../model/javasyntax/statement/SynchronizedStatement.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";
import type { LocalVariableMaker } from "./LocalVariableMaker.ts";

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

function castLocalVariableReference(
  value: unknown,
): ClassFileLocalVariableReferenceExpression | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!(value instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

export class SynchronizedStatementMaker {
  public static make(
    localVariableMaker: LocalVariableMaker,
    statements: Statements,
    tryStatements: Statements,
  ): Statement {
    const checkedStatements = requireJavaReference(statements);
    let monitor = requireJavaReference(
      requireJavaReference(checkedStatements.removeLast()).getMonitor(),
    );
    let localVariable: AbstractLocalVariable | null = null;

    if (monitor.isLocalVariableReferenceExpression()) {
      if (!checkedStatements.isEmpty()) {
        const expression = requireJavaReference(
          requireJavaReference(checkedStatements.removeLast()).getExpression(),
        );

        if (
          expression.isBinaryOperatorExpression() &&
          requireJavaReference(
            expression.getLeftExpression(),
          ).isLocalVariableReferenceExpression()
        ) {
          castLocalVariableReference(monitor);
          const left = requireJavaReference(
            castLocalVariableReference(expression.getLeftExpression()),
          );
          monitor = expression.getRightExpression();
          localVariable = left.getLocalVariable();
        }
      }
    } else if (monitor.isBinaryOperatorExpression()) {
      if (
        requireJavaReference(
          monitor.getLeftExpression(),
        ).isLocalVariableReferenceExpression()
      ) {
        const left = requireJavaReference(
          castLocalVariableReference(monitor.getLeftExpression()),
        );
        monitor = monitor.getRightExpression();
        localVariable = left.getLocalVariable();
      }
    }

    new RemoveMonitorExitVisitor(localVariable).visitStatements(
      requireJavaReference(tryStatements),
    );

    requireJavaReference(localVariableMaker).removeLocalVariable(
      localVariable as AbstractLocalVariable,
    );

    return new SynchronizedStatement(monitor, tryStatements);
  }
}

class RemoveMonitorExitVisitor extends AbstractJavaSyntaxVisitor {
  protected localVariable: AbstractLocalVariable | null;

  public constructor(localVariable: AbstractLocalVariable | null) {
    super();
    this.localVariable = localVariable;
  }

  public override visitStatements(list: Statements): void {
    const checkedList = requireJavaReference(list);

    if (!checkedList.isEmpty()) {
      const iterator = checkedList.iterator();

      while (iterator.hasNext()) {
        const statement: Statement = requireJavaReference(iterator.next());

        if (statement.isMonitorExitStatement()) {
          const monitor: Expression = requireJavaReference(
            statement.getMonitor(),
          );

          if (monitor.isLocalVariableReferenceExpression()) {
            const reference = requireJavaReference(
              castLocalVariableReference(monitor),
            );

            if (reference.getLocalVariable() === this.localVariable) {
              iterator.remove();
            }
          }
        } else {
          statement.accept(this);
        }
      }
    }
  }
}
