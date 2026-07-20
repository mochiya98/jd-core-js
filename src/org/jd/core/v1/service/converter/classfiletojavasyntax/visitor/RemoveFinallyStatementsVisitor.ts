/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import { BooleanExpression } from "../../../../model/javasyntax/expression/BooleanExpression.ts";
import type { AssertStatement } from "../../../../model/javasyntax/statement/AssertStatement.ts";
import type { BaseStatement } from "../../../../model/javasyntax/statement/BaseStatement.ts";
import type { BreakStatement } from "../../../../model/javasyntax/statement/BreakStatement.ts";
import type { ByteCodeStatement } from "../../../../model/javasyntax/statement/ByteCodeStatement.ts";
import type { CommentStatement } from "../../../../model/javasyntax/statement/CommentStatement.ts";
import type { ContinueStatement } from "../../../../model/javasyntax/statement/ContinueStatement.ts";
import type { DoWhileStatement } from "../../../../model/javasyntax/statement/DoWhileStatement.ts";
import type { ExpressionStatement } from "../../../../model/javasyntax/statement/ExpressionStatement.ts";
import type { ForEachStatement } from "../../../../model/javasyntax/statement/ForEachStatement.ts";
import type { ForStatement } from "../../../../model/javasyntax/statement/ForStatement.ts";
import type { IfElseStatement } from "../../../../model/javasyntax/statement/IfElseStatement.ts";
import type { IfStatement } from "../../../../model/javasyntax/statement/IfStatement.ts";
import { LabelStatement } from "../../../../model/javasyntax/statement/LabelStatement.ts";
import type { LambdaExpressionStatement } from "../../../../model/javasyntax/statement/LambdaExpressionStatement.ts";
import type { LocalVariableDeclarationStatement } from "../../../../model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import type { NoStatement } from "../../../../model/javasyntax/statement/NoStatement.ts";
import type { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { ReturnStatement } from "../../../../model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import type {
  SwitchStatement,
  SwitchStatementDefaultLabel,
  SwitchStatementExpressionLabel,
  SwitchStatementLabelBlock,
  SwitchStatementMultiLabelsBlock,
} from "../../../../model/javasyntax/statement/SwitchStatement.ts";
import type { SynchronizedStatement } from "../../../../model/javasyntax/statement/SynchronizedStatement.ts";
import type { ThrowStatement } from "../../../../model/javasyntax/statement/ThrowStatement.ts";
import type {
  TryStatement,
  TryStatementCatchClause,
  TryStatementResource,
} from "../../../../model/javasyntax/statement/TryStatement.ts";
import type { TypeDeclarationStatement } from "../../../../model/javasyntax/statement/TypeDeclarationStatement.ts";
import { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";
import { ClassFileTryStatement } from "../model/javasyntax/statement/ClassFileTryStatement.ts";
import type { LocalVariableMaker } from "../util/LocalVariableMaker.ts";
import { DeclaredSyntheticLocalVariableVisitor } from "./DeclaredSyntheticLocalVariableVisitor.ts";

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

function castClassFileTryStatement(statement: TryStatement): ClassFileTryStatement {
  if (!(statement instanceof ClassFileTryStatement)) {
    throw javaError("ClassCastException");
  }
  return statement;
}

function castStatements(statement: BaseStatement | null | undefined): Statements | null {
  if (statement === null || statement === undefined) {
    return null;
  }
  if (!(statement instanceof Statements)) {
    throw javaError("ClassCastException");
  }
  return statement;
}

export class RemoveFinallyStatementsVisitor extends AbstractJavaSyntaxVisitor {
  protected declaredSyntheticLocalVariableVisitor =
    new DeclaredSyntheticLocalVariableVisitor();
  protected localVariableMaker: LocalVariableMaker;
  protected statementCountInFinally = 0;
  protected statementCountToRemove = 0;
  protected lastFinallyStatementIsATryStatement = false;

  public constructor(localVariableMaker: LocalVariableMaker) {
    super();
    this.localVariableMaker = localVariableMaker;
  }

  public init(): void {
    this.statementCountInFinally = 0;
    this.statementCountToRemove = 0;
    this.lastFinallyStatementIsATryStatement = false;
  }

  public override visitStatements(statements: Statements): void {
    const size = statements.size();

    if (size > 0) {
      let i = size;
      const oldStatementCountToRemove = this.statementCountToRemove;
      const lastStatement = requireJavaReference(statements.getLast());

      if (
        lastStatement.isReturnExpressionStatement() ||
        lastStatement.isReturnStatement()
      ) {
        this.statementCountToRemove = this.statementCountInFinally;
        i--;
      } else if (lastStatement.isThrowStatement()) {
        this.statementCountToRemove = 0;
        i--;
      } else if (
        lastStatement.isContinueStatement() ||
        lastStatement.isBreakStatement()
      ) {
        i--;
      } else {
        const whileStatement = RemoveFinallyStatementsVisitor.getInfiniteWhileStatement(
          lastStatement,
        );

        if (whileStatement !== null) {
          this.statementCountToRemove = 0;
          i--;
          requireJavaReference(whileStatement.getStatements()).accept(this);
        }
      }

      if (this.statementCountToRemove > 0) {
        if (
          !this.lastFinallyStatementIsATryStatement &&
          i > 0 &&
          requireJavaReference(statements.get(i - 1)).isTryStatement()
        ) {
          requireJavaReference(statements.get(i - 1)).accept(this);
          this.statementCountToRemove = 0;
          i--;
        } else {
          this.declaredSyntheticLocalVariableVisitor.init();

          if (i > this.statementCountToRemove) {
            const from = i - this.statementCountToRemove;
            for (let index = from; index < i; index++) {
              requireJavaReference(statements.get(index)).accept(
                this.declaredSyntheticLocalVariableVisitor,
              );
            }
            lastStatement.accept(this.declaredSyntheticLocalVariableVisitor);
            this.removeRange(statements, from, i);
            i -= this.statementCountToRemove;
            this.statementCountToRemove = 0;
          } else {
            for (const statement of statements) {
              requireJavaReference(statement).accept(
                this.declaredSyntheticLocalVariableVisitor,
              );
            }
            statements.clear();
            if (i < size) {
              statements.add(lastStatement);
            }
            this.statementCountToRemove -= i;
            i = 0;
          }
        }
      }

      while (i-- > 0) {
        requireJavaReference(statements.get(i)).accept(this);

        if (this.statementCountToRemove > 0) {
          if (i + this.statementCountToRemove < statements.size()) {
            this.removeRange(
              statements,
              i + 1,
              i + 1 + this.statementCountToRemove,
            );
            this.statementCountToRemove = 0;
          }
        }
      }

      this.statementCountToRemove = oldStatementCountToRemove;
    }
  }

  private static getInfiniteWhileStatement(
    initialStatement: Statement,
  ): WhileStatement | null {
    let statement: Statement | null = initialStatement;

    if (statement.isLabelStatement()) {
      if (!(statement instanceof LabelStatement)) {
        throw javaError("ClassCastException");
      }
      statement = statement.getStatement() as Statement | null;
    }

    if (statement === null || !statement.isWhileStatement()) {
      return null;
    }
    if (!(statement instanceof WhileStatement)) {
      throw javaError("ClassCastException");
    }

    const condition = requireJavaReference(statement.getCondition());
    if (!condition.isBooleanExpression()) {
      return null;
    }
    if (!(condition instanceof BooleanExpression)) {
      throw javaError("ClassCastException");
    }
    if (condition.isFalse()) {
      return null;
    }

    return statement;
  }

  public override visitIfElseStatement(statement: IfElseStatement): void {
    requireJavaReference(statement.getStatements()).accept(this);
    requireJavaReference(statement.getElseStatements()).accept(this);
  }

  public override visitSwitchStatement(statement: SwitchStatement): void {
    for (const block of requireJavaReference(statement.getBlocks())) {
      requireJavaReference(block).getStatements().accept(this);
    }
  }

  public override visitTryStatement(statement: TryStatement): void {
    const oldLastFinallyStatementIsTryStatement =
      this.lastFinallyStatementIsATryStatement;
    const tryStatement = castClassFileTryStatement(statement);
    const tryStatements = castStatements(tryStatement.getTryStatements());
    const finallyStatements = castStatements(tryStatement.getFinallyStatements());

    if (finallyStatements !== null) {
      switch (finallyStatements.size()) {
        case 0:
          break;
        case 1:
          requireJavaReference(finallyStatements.getFirst()).accept(this);
          break;
        default:
          for (const finallyStatement of finallyStatements) {
            requireJavaReference(finallyStatement).accept(this);
          }
          break;
      }

      if (
        this.statementCountInFinally === 0 &&
        finallyStatements.size() > 0
      ) {
        this.lastFinallyStatementIsATryStatement = requireJavaReference(
          finallyStatements.getLast(),
        ).isTryStatement();
      }
    }

    if (
      tryStatement.isJsr() ||
      finallyStatements === null ||
      finallyStatements.size() === 0
    ) {
      requireJavaReference(tryStatements).accept(this);
      this.safeAcceptListStatement(statement.getCatchClauses());
    } else if (tryStatement.isEclipse()) {
      const catchClauses = statement.getCatchClauses();
      const oldStatementCountInFinally = this.statementCountInFinally;
      const finallyStatementsSize = finallyStatements.size();

      this.statementCountInFinally += finallyStatementsSize;
      requireJavaReference(tryStatements).accept(this);
      this.statementCountToRemove = finallyStatementsSize;

      if (catchClauses !== null && catchClauses !== undefined) {
        for (const catchClause of catchClauses) {
          requireJavaReference(catchClause).getStatements().accept(this);
        }
      }

      this.statementCountInFinally = oldStatementCountInFinally;

      if (statement.getResources() != null) {
        tryStatement.setFinallyStatements(null);
      }
    } else {
      const catchClauses = statement.getCatchClauses();
      const oldStatementCountInFinally = this.statementCountInFinally;
      const oldStatementCountToRemove = this.statementCountToRemove;
      const finallyStatementsSize = finallyStatements.size();

      this.statementCountInFinally += finallyStatementsSize;
      this.statementCountToRemove += finallyStatementsSize;
      requireJavaReference(tryStatements).accept(this);

      if (catchClauses !== null && catchClauses !== undefined) {
        for (const catchClause of catchClauses) {
          requireJavaReference(catchClause).getStatements().accept(this);
        }
      }

      this.statementCountInFinally = oldStatementCountInFinally;
      this.statementCountToRemove = oldStatementCountToRemove;

      if (statement.getResources() != null) {
        tryStatement.setFinallyStatements(null);
      }
    }

    this.lastFinallyStatementIsATryStatement =
      oldLastFinallyStatementIsTryStatement;
  }

  public override visitDoWhileStatement(statement: DoWhileStatement): void {
    this.safeAccept(statement.getStatements());
  }
  public override visitForEachStatement(statement: ForEachStatement): void {
    this.safeAccept(statement.getStatements());
  }
  public override visitForStatement(statement: ForStatement): void {
    this.safeAccept(statement.getStatements());
  }
  public override visitIfStatement(statement: IfStatement): void {
    this.safeAccept(statement.getStatements());
  }
  public override visitSynchronizedStatement(statement: SynchronizedStatement): void {
    this.safeAccept(statement.getStatements());
  }
  public override visitTryStatementCatchClause(statement: TryStatementCatchClause): void {
    this.safeAccept(statement.getStatements());
  }
  public override visitWhileStatement(statement: WhileStatement): void {
    this.safeAccept(statement.getStatements());
  }
  public override visitSwitchStatementLabelBlock(statement: SwitchStatementLabelBlock): void {
    requireJavaReference(statement.getStatements()).accept(this);
  }
  public override visitSwitchStatementMultiLabelsBlock(statement: SwitchStatementMultiLabelsBlock): void {
    requireJavaReference(statement.getStatements()).accept(this);
  }

  public override visitAssertStatement(_statement: AssertStatement): void {}
  public override visitBreakStatement(_statement: BreakStatement): void {}
  public override visitByteCodeStatement(_statement: ByteCodeStatement): void {}
  public override visitCommentStatement(_statement: CommentStatement): void {}
  public override visitContinueStatement(_statement: ContinueStatement): void {}
  public override visitExpressionStatement(_statement: ExpressionStatement): void {}
  public override visitLabelStatement(_statement: LabelStatement): void {}
  public override visitLambdaExpressionStatement(_statement: LambdaExpressionStatement): void {}
  public override visitLocalVariableDeclarationStatement(_statement: LocalVariableDeclarationStatement): void {}
  public override visitNoStatement(_statement: NoStatement): void {}
  public override visitReturnExpressionStatement(_statement: ReturnExpressionStatement): void {}
  public override visitReturnStatement(_statement: ReturnStatement): void {}
  public override visitSwitchStatementDefaultLabel(_statement: SwitchStatementDefaultLabel): void {}
  public override visitSwitchStatementExpressionLabel(_statement: SwitchStatementExpressionLabel): void {}
  public override visitThrowStatement(_statement: ThrowStatement): void {}
  public override visitTryStatementResource(_statement: TryStatementResource): void {}
  public override visitTypeDeclarationStatement(_statement: TypeDeclarationStatement): void {}

  private removeRange(statements: Statements, from: number, to: number): void {
    for (let index = to - 1; index >= from; index--) {
      statements.remove(index);
    }
  }
}
