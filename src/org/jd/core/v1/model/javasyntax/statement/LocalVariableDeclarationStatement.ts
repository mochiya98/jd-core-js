/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseLocalVariableDeclarator } from "../declaration/BaseLocalVariableDeclarator.ts";
import type { DeclarationVisitor } from "../declaration/DeclarationVisitor.ts";
import { LocalVariableDeclaration } from "../declaration/LocalVariableDeclaration.ts";
import type { BaseExpression } from "../expression/BaseExpression.ts";
import type { Expression } from "../expression/Expression.ts";
import { UNKNOWN_LINE_NUMBER } from "../expression/Expression.ts";
import { NoExpression } from "../expression/NoExpression.ts";
import type { Type } from "../type/Type.ts";
import type {
  DefaultList,
  JavaIterator,
} from "../../../util/DefaultList.ts";
import { DefaultList as DefaultListRuntime } from "../../../util/DefaultList.ts";
import { NoStatement } from "./NoStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function isStatementVisitor(
  visitor: DeclarationVisitor | StatementVisitor,
): visitor is StatementVisitor {
  return (
    typeof (
      visitor as Partial<StatementVisitor>
    ).visitLocalVariableDeclarationStatement === "function"
  );
}

export class LocalVariableDeclarationStatement
  extends LocalVariableDeclaration
  implements Statement
{
  public constructor(
    type: Type | null,
    localVariableDeclarators: BaseLocalVariableDeclarator | null,
  ) {
    super(type, localVariableDeclarators);
  }

  public isList(): boolean {
    return false;
  }

  public getFirst(): Statement {
    return this;
  }

  public getLast(): Statement {
    return this;
  }

  public getList(): DefaultList<Statement> {
    throw javaError("UnsupportedOperationException");
  }

  public size(): number {
    return 1;
  }

  public iterator(): JavaIterator<Statement> {
    let hasNext = true;

    return {
      hasNext: (): boolean => hasNext,
      next: (): Statement => {
        if (hasNext) {
          hasNext = false;
          return this;
        }

        throw javaError("NoSuchElementException");
      },
      remove: (): void => {
        throw javaError("UnsupportedOperationException");
      },
    };
  }

  public [Symbol.iterator](): Iterator<Statement> {
    const iterator = this.iterator();

    return {
      next: (): IteratorResult<Statement> => {
        if (!iterator.hasNext()) {
          return { done: true, value: undefined };
        }

        return { done: false, value: iterator.next() };
      },
    };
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
    return true;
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
    return false;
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

  public getElseStatements(): import("./BaseStatement.ts").BaseStatement {
    return NoStatement.NO_STATEMENT;
  }

  public getFinallyStatements(): import("./BaseStatement.ts").BaseStatement {
    return NoStatement.NO_STATEMENT;
  }

  public getStatements(): import("./BaseStatement.ts").BaseStatement {
    return NoStatement.NO_STATEMENT;
  }

  public getTryStatements(): import("./BaseStatement.ts").BaseStatement {
    return NoStatement.NO_STATEMENT;
  }

  public getInit(): BaseExpression {
    return NoExpression.NO_EXPRESSION;
  }

  public getUpdate(): BaseExpression {
    return NoExpression.NO_EXPRESSION;
  }

  public getCatchClauses(): DefaultList<Statement> {
    return DefaultListRuntime.emptyList<Statement>();
  }

  public getLineNumber(): number {
    return UNKNOWN_LINE_NUMBER;
  }

  public override accept(visitor: DeclarationVisitor): void;
  public override accept(visitor: StatementVisitor): void;
  public override accept(
    visitor: DeclarationVisitor | StatementVisitor,
  ): void {
    if (isStatementVisitor(visitor)) {
      visitor.visitLocalVariableDeclarationStatement(this);
    } else {
      visitor.visitLocalVariableDeclaration(this);
    }
  }

  public override toString(): string {
    return `LocalVariableDeclarationStatement{${String(this.type)} ${String(this.localVariableDeclarators)}}`;
  }
}
