/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import {
  TryStatement,
  TryStatementCatchClause,
  TryStatementResource,
} from "../../../../model/javasyntax/statement/TryStatement.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileTryStatement } from "../model/javasyntax/statement/ClassFileTryStatement.ts";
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

function castNullable<T>(
  value: unknown,
  constructor: abstract new (...args: never[]) => T,
): T | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!(value instanceof constructor)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castLocalVariableReference(
  value: unknown,
): ClassFileLocalVariableReferenceExpression | null {
  return castNullable(value, ClassFileLocalVariableReferenceExpression);
}

function castMethodInvocation(
  value: unknown,
): MethodInvocationExpression | null {
  return castNullable(value, MethodInvocationExpression);
}

function castObjectType(value: unknown): ObjectType | null {
  return castNullable(value, ObjectType);
}

function javaStringEquals(
  left: string | null | undefined,
  right: string,
): boolean {
  return requireJavaReference(left) === right;
}

export class TryWithResourcesStatementMaker {
  public static make(
    localVariableMaker: LocalVariableMaker,
    statements: Statements,
    tryStatements: Statements,
    catchClauses: DefaultList<TryStatementCatchClause | null>,
    finallyStatements: Statements | null,
  ): Statement | null {
    const checkedStatements = requireJavaReference(statements);
    const size = checkedStatements.size();

    if (
      size < 2 ||
      finallyStatements === null ||
      finallyStatements === undefined ||
      finallyStatements.size() !== 1 ||
      !TryWithResourcesStatementMaker.checkThrowable(catchClauses)
    ) {
      return null;
    }

    let statement = requireJavaReference(checkedStatements.get(size - 2));

    if (!statement.isExpressionStatement()) {
      return null;
    }

    let expression = requireJavaReference(statement.getExpression());

    if (!expression.isBinaryOperatorExpression()) {
      return null;
    }

    const binaryExpression = expression;
    expression = requireJavaReference(binaryExpression.getLeftExpression());

    if (!expression.isLocalVariableReferenceExpression()) {
      return null;
    }

    const resourceLocalVariable = requireJavaReference(
      castLocalVariableReference(expression),
    ).getLocalVariable();

    statement = requireJavaReference(checkedStatements.get(size - 1));

    if (!statement.isExpressionStatement()) {
      return null;
    }

    expression = requireJavaReference(statement.getExpression());

    if (!expression.isBinaryOperatorExpression()) {
      return null;
    }

    expression = requireJavaReference(expression.getLeftExpression());

    if (!expression.isLocalVariableReferenceExpression()) {
      return null;
    }

    const throwableLocalVariable = requireJavaReference(
      castLocalVariableReference(expression),
    ).getLocalVariable();

    statement = requireJavaReference(finallyStatements.getFirst());

    if (
      statement.isIfStatement() &&
      resourceLocalVariable ===
        TryWithResourcesStatementMaker.getLocalVariable(
          requireJavaReference(statement.getCondition()),
        )
    ) {
      statement = requireJavaReference(
        requireJavaReference(statement.getStatements()).getFirst(),
      );

      if (statement.isIfElseStatement()) {
        return TryWithResourcesStatementMaker.parsePatternAddSuppressed(
          localVariableMaker,
          checkedStatements,
          tryStatements,
          finallyStatements,
          binaryExpression,
          resourceLocalVariable,
          throwableLocalVariable,
          statement,
        );
      }
      if (statement.isExpressionStatement()) {
        return TryWithResourcesStatementMaker.parsePatternCloseResource(
          localVariableMaker,
          checkedStatements,
          tryStatements,
          finallyStatements,
          binaryExpression,
          resourceLocalVariable,
          throwableLocalVariable,
          statement,
        );
      }
    }

    if (statement.isExpressionStatement()) {
      return TryWithResourcesStatementMaker.parsePatternCloseResource(
        localVariableMaker,
        checkedStatements,
        tryStatements,
        finallyStatements,
        binaryExpression,
        resourceLocalVariable,
        throwableLocalVariable,
        statement,
      );
    }

    return null;
  }

  protected static parsePatternAddSuppressed(
    localVariableMaker: LocalVariableMaker,
    statements: Statements,
    tryStatements: Statements,
    finallyStatements: Statements,
    binaryExpression: Expression,
    resourceLocalVariable: AbstractLocalVariable,
    throwableLocalVariable: AbstractLocalVariable,
    statement: Statement,
  ): Statement | null {
    if (!statement.isIfElseStatement()) {
      return null;
    }

    const ifElseStatement = statement;
    statement = requireJavaReference(
      requireJavaReference(ifElseStatement.getStatements()).getFirst(),
    );

    if (!statement.isTryStatement()) {
      return null;
    }

    const closeTryStatement = statement;
    statement = requireJavaReference(
      requireJavaReference(ifElseStatement.getElseStatements()).getFirst(),
    );

    if (!statement.isExpressionStatement()) {
      return null;
    }

    let expression = requireJavaReference(statement.getExpression());

    if (!expression.isMethodInvocationExpression()) {
      return null;
    }

    let invocation = requireJavaReference(castMethodInvocation(expression));

    if (
      closeTryStatement.getFinallyStatements() !== null &&
      closeTryStatement.getFinallyStatements() !== undefined
    ) {
      return null;
    }
    if (
      throwableLocalVariable !==
      TryWithResourcesStatementMaker.getLocalVariable(
        requireJavaReference(ifElseStatement.getCondition()),
      )
    ) {
      return null;
    }
    if (
      !TryWithResourcesStatementMaker.checkThrowable(
        closeTryStatement.getCatchClauses() as unknown as DefaultList<
          TryStatementCatchClause | null
        >,
      ) ||
      !TryWithResourcesStatementMaker.checkCloseInvocation(
        invocation,
        resourceLocalVariable,
      )
    ) {
      return null;
    }

    statement = requireJavaReference(
      requireJavaReference(closeTryStatement.getTryStatements()).getFirst(),
    );

    if (!statement.isExpressionStatement()) {
      return null;
    }

    expression = requireJavaReference(statement.getExpression());

    if (!expression.isMethodInvocationExpression()) {
      return null;
    }

    invocation = requireJavaReference(castMethodInvocation(expression));

    if (
      !TryWithResourcesStatementMaker.checkCloseInvocation(
        invocation,
        resourceLocalVariable,
      )
    ) {
      return null;
    }

    const firstCatchClause = requireJavaReference(
      requireJavaReference(closeTryStatement.getCatchClauses()).getFirst(),
    );
    statement = requireJavaReference(
      requireJavaReference(firstCatchClause.getStatements()).getFirst(),
    );

    if (!statement.isExpressionStatement()) {
      return null;
    }

    expression = requireJavaReference(statement.getExpression());

    if (!expression.isMethodInvocationExpression()) {
      return null;
    }

    invocation = requireJavaReference(castMethodInvocation(expression));

    if (
      !javaStringEquals(invocation.getName(), "addSuppressed") ||
      !javaStringEquals(
        invocation.getDescriptor(),
        "(Ljava/lang/Throwable;)V",
      )
    ) {
      return null;
    }

    expression = requireJavaReference(invocation.getExpression());

    if (!expression.isLocalVariableReferenceExpression()) {
      return null;
    }
    if (
      requireJavaReference(castLocalVariableReference(expression)).getLocalVariable() !==
      throwableLocalVariable
    ) {
      return null;
    }

    return TryWithResourcesStatementMaker.newTryStatement(
      localVariableMaker,
      statements,
      tryStatements,
      finallyStatements,
      binaryExpression,
      resourceLocalVariable,
      throwableLocalVariable,
    );
  }

  protected static checkThrowable(
    catchClauses: DefaultList<TryStatementCatchClause | null>,
  ): boolean {
    const checkedCatchClauses = requireJavaReference(catchClauses);

    return (
      checkedCatchClauses.size() === 1 &&
      requireJavaReference(
        requireJavaReference(checkedCatchClauses.get(0)).getType(),
      ).equals(ObjectType.TYPE_THROWABLE)
    );
  }

  protected static getLocalVariable(
    condition: Expression,
  ): AbstractLocalVariable | null {
    const checkedCondition = requireJavaReference(condition);

    if (!checkedCondition.isBinaryOperatorExpression()) {
      return null;
    }

    if (
      !javaStringEquals(checkedCondition.getOperator(), "!=") ||
      !requireJavaReference(
        checkedCondition.getRightExpression(),
      ).isNullExpression() ||
      !requireJavaReference(
        checkedCondition.getLeftExpression(),
      ).isLocalVariableReferenceExpression()
    ) {
      return null;
    }

    return requireJavaReference(
      castLocalVariableReference(checkedCondition.getLeftExpression()),
    ).getLocalVariable();
  }

  protected static checkCloseInvocation(
    invocation: MethodInvocationExpression,
    localVariable: AbstractLocalVariable,
  ): boolean {
    const checkedInvocation = requireJavaReference(invocation);

    if (
      javaStringEquals(checkedInvocation.getName(), "close") &&
      javaStringEquals(checkedInvocation.getDescriptor(), "()V")
    ) {
      const expression = requireJavaReference(checkedInvocation.getExpression());

      if (expression.isLocalVariableReferenceExpression()) {
        return (
          requireJavaReference(
            castLocalVariableReference(expression),
          ).getLocalVariable() === localVariable
        );
      }
    }

    return false;
  }

  protected static parsePatternCloseResource(
    localVariableMaker: LocalVariableMaker,
    statements: Statements,
    tryStatements: Statements,
    finallyStatements: Statements,
    binaryExpression: Expression,
    resourceLocalVariable: AbstractLocalVariable,
    throwableLocalVariable: AbstractLocalVariable,
    statement: Statement,
  ): Statement | null {
    let expression = requireJavaReference(statement.getExpression());

    if (!expression.isMethodInvocationExpression()) {
      return null;
    }

    const invocation = requireJavaReference(castMethodInvocation(expression));

    if (
      !javaStringEquals(invocation.getName(), "$closeResource") ||
      !javaStringEquals(
        invocation.getDescriptor(),
        "(Ljava/lang/Throwable;Ljava/lang/AutoCloseable;)V",
      )
    ) {
      return null;
    }

    const parameters = requireJavaReference(
      invocation.getParameters(),
    ).getList();
    expression = requireJavaReference(parameters.getFirst());

    if (!expression.isLocalVariableReferenceExpression()) {
      return null;
    }
    if (
      requireJavaReference(castLocalVariableReference(expression)).getLocalVariable() !==
      throwableLocalVariable
    ) {
      return null;
    }

    expression = requireJavaReference(parameters.get(1));

    if (!expression.isLocalVariableReferenceExpression()) {
      return null;
    }
    if (
      requireJavaReference(castLocalVariableReference(expression)).getLocalVariable() !==
      resourceLocalVariable
    ) {
      return null;
    }

    return TryWithResourcesStatementMaker.newTryStatement(
      localVariableMaker,
      statements,
      tryStatements,
      finallyStatements,
      binaryExpression,
      resourceLocalVariable,
      throwableLocalVariable,
    );
  }

  protected static newTryStatement(
    localVariableMaker: LocalVariableMaker,
    statements: Statements,
    tryStatements: Statements,
    finallyStatements: Statements,
    binaryExpression: Expression,
    resourceLocalVariable: AbstractLocalVariable,
    throwableLocalVariable: AbstractLocalVariable,
  ): ClassFileTryStatement {
    requireJavaReference(statements).removeLast();
    statements.removeLast();
    requireJavaReference(resourceLocalVariable).setDeclared(true);
    requireJavaReference(localVariableMaker).removeLocalVariable(
      throwableLocalVariable,
    );

    const resources = new DefaultList<TryStatementResource | null>();
    resources.add(
      new TryStatement.Resource(
        castObjectType(resourceLocalVariable.getType()),
        resourceLocalVariable.getName(),
        binaryExpression.getRightExpression(),
      ),
    );

    return new ClassFileTryStatement(
      resources,
      tryStatements,
      null,
      finallyStatements,
      false,
      false,
    );
  }
}
