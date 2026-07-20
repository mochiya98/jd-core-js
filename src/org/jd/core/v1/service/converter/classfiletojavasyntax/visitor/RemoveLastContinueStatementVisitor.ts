/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { AssertStatement } from "../../../../model/javasyntax/statement/AssertStatement.ts";
import type { BreakStatement } from "../../../../model/javasyntax/statement/BreakStatement.ts";
import type { ByteCodeStatement } from "../../../../model/javasyntax/statement/ByteCodeStatement.ts";
import type { CommentStatement } from "../../../../model/javasyntax/statement/CommentStatement.ts";
import { ContinueStatement } from "../../../../model/javasyntax/statement/ContinueStatement.ts";
import type { DoWhileStatement } from "../../../../model/javasyntax/statement/DoWhileStatement.ts";
import type { ExpressionStatement } from "../../../../model/javasyntax/statement/ExpressionStatement.ts";
import type { ForEachStatement } from "../../../../model/javasyntax/statement/ForEachStatement.ts";
import type { ForStatement } from "../../../../model/javasyntax/statement/ForStatement.ts";
import type { IfElseStatement } from "../../../../model/javasyntax/statement/IfElseStatement.ts";
import type { IfStatement } from "../../../../model/javasyntax/statement/IfStatement.ts";
import type { LabelStatement } from "../../../../model/javasyntax/statement/LabelStatement.ts";
import type { LambdaExpressionStatement } from "../../../../model/javasyntax/statement/LambdaExpressionStatement.ts";
import type { LocalVariableDeclarationStatement } from "../../../../model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import type { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { ReturnStatement } from "../../../../model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import type { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import type {
  SwitchStatement,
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
import type { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";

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
    typeof candidate.getLineNumber === "function" &&
    typeof candidate.getFirst === "function" &&
    typeof candidate.iterator === "function"
  );
}

function castStatement(value: unknown): Statement | null {
  if (value === null) {
    return null;
  }

  if (!isStatement(value)) {
    throw javaError("ClassCastException");
  }

  return value;
}

export class RemoveLastContinueStatementVisitor extends AbstractJavaSyntaxVisitor {
  public override visitStatements(list: Statements): void {
    if (!list.isEmpty()) {
      const last = requireJavaReference(castStatement(list.getLast()));

      if (last.constructor === ContinueStatement) {
        list.removeLast();
        this.visitStatements(list);
      } else {
        last.accept(this);
      }
    }
  }

  public override visitIfElseStatement(statement: IfElseStatement): void {
    this.safeAccept(statement.getStatements());
    requireJavaReference(statement.getElseStatements()).accept(this);
  }

  public override visitTryStatement(statement: TryStatement): void {
    requireJavaReference(statement.getTryStatements()).accept(this);
    this.safeAcceptListStatement(statement.getCatchClauses());
    this.safeAccept(statement.getFinallyStatements());
  }

  public override visitSwitchStatement(statement: SwitchStatement): void {
    this.acceptListStatement(statement.getBlocks());
  }

  public override visitSwitchStatementLabelBlock(statement: SwitchStatementLabelBlock): void {
    requireJavaReference(statement.getStatements()).accept(this);
  }

  public override visitSwitchStatementMultiLabelsBlock(statement: SwitchStatementMultiLabelsBlock): void {
    requireJavaReference(statement.getStatements()).accept(this);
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

  public override visitDoWhileStatement(_statement: DoWhileStatement): void {}
  public override visitForEachStatement(_statement: ForEachStatement): void {}
  public override visitForStatement(_statement: ForStatement): void {}
  public override visitWhileStatement(_statement: WhileStatement): void {}
  public override visitAssertStatement(_statement: AssertStatement): void {}
  public override visitBreakStatement(_statement: BreakStatement): void {}
  public override visitByteCodeStatement(_statement: ByteCodeStatement): void {}
  public override visitCommentStatement(_statement: CommentStatement): void {}
  public override visitContinueStatement(_statement: ContinueStatement): void {}
  public override visitExpressionStatement(_statement: ExpressionStatement): void {}
  public override visitLabelStatement(_statement: LabelStatement): void {}
  public override visitLambdaExpressionStatement(_statement: LambdaExpressionStatement): void {}
  public override visitLocalVariableDeclarationStatement(_statement: LocalVariableDeclarationStatement): void {}
  public override visitReturnExpressionStatement(_statement: ReturnExpressionStatement): void {}
  public override visitReturnStatement(_statement: ReturnStatement): void {}
  public override visitSwitchStatementExpressionLabel(_statement: SwitchStatementExpressionLabel): void {}
  public override visitThrowStatement(_statement: ThrowStatement): void {}
  public override visitTypeDeclarationStatement(_statement: TypeDeclarationStatement): void {}
  public override visitTryStatementResource(_statement: TryStatementResource): void {}
}
