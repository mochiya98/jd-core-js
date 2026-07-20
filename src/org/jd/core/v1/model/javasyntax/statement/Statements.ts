/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseExpression } from "../expression/BaseExpression.ts";
import type { Expression } from "../expression/Expression.ts";
import { UNKNOWN_LINE_NUMBER } from "../expression/Expression.ts";
import { NoExpression } from "../expression/NoExpression.ts";
import { NoStatement } from "./NoStatement.ts";
import type { Statement } from "./Statement.ts";
import type { BaseStatement } from "./BaseStatement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function isStatement(value: unknown): value is Statement {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) {
    return false;
  }

  const candidate = value as Partial<Record<keyof Statement, unknown>>;

  return (
    typeof candidate.accept === "function" &&
    typeof candidate.isStatements === "function" &&
    typeof candidate.getLineNumber === "function" &&
    typeof candidate.getFirst === "function" &&
    typeof candidate.iterator === "function"
  );
}

export class Statements
  extends DefaultList<Statement>
  implements BaseStatement
{
  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<Statement>);
  public constructor(statement: Statement, ...statements: Statement[]);
  public constructor(
    first?: number | Iterable<Statement> | Statement | null,
    ...statements: Statement[]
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
      super(first as Statement, ...statements);
      return;
    }

    if (first === null || first === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    if (first instanceof DefaultList) {
      super(first);
      return;
    }

    if (isStatement(first)) {
      super(1);
      this.add(first);
      return;
    }

    super(first);
  }

  public isBreakStatement(): boolean {
    return false;
  }

  public isContinueStatement(): boolean {
    return false;
  }

  public isExpressionStatement(): boolean {
    return false;
  }

  public isForStatement(): boolean {
    return false;
  }

  public isIfStatement(): boolean {
    return false;
  }

  public isIfElseStatement(): boolean {
    return false;
  }

  public isLabelStatement(): boolean {
    return false;
  }

  public isLambdaExpressionStatement(): boolean {
    return false;
  }

  public isLocalVariableDeclarationStatement(): boolean {
    return false;
  }

  public isMonitorEnterStatement(): boolean {
    return false;
  }

  public isMonitorExitStatement(): boolean {
    return false;
  }

  public isReturnStatement(): boolean {
    return false;
  }

  public isReturnExpressionStatement(): boolean {
    return false;
  }

  public isStatements(): boolean {
    return true;
  }

  public isSwitchStatement(): boolean {
    return false;
  }

  public isSwitchStatementLabelBlock(): boolean {
    return false;
  }

  public isSwitchStatementMultiLabelsBlock(): boolean {
    return false;
  }

  public isThrowStatement(): boolean {
    return false;
  }

  public isTryStatement(): boolean {
    return false;
  }

  public isWhileStatement(): boolean {
    return false;
  }

  public getCondition(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getExpression(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getMonitor(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public getElseStatements(): BaseStatement {
    return NoStatement.NO_STATEMENT;
  }

  public getFinallyStatements(): BaseStatement {
    return NoStatement.NO_STATEMENT;
  }

  public getStatements(): BaseStatement {
    return NoStatement.NO_STATEMENT;
  }

  public getTryStatements(): BaseStatement {
    return NoStatement.NO_STATEMENT;
  }

  public getInit(): BaseExpression {
    return NoExpression.NO_EXPRESSION;
  }

  public getUpdate(): BaseExpression {
    return NoExpression.NO_EXPRESSION;
  }

  public getCatchClauses(): DefaultList<Statement> {
    return DefaultList.emptyList<Statement>();
  }

  public getLineNumber(): number {
    return UNKNOWN_LINE_NUMBER;
  }

  public accept(visitor: StatementVisitor): void {
    visitor.visitStatements(this);
  }
}
