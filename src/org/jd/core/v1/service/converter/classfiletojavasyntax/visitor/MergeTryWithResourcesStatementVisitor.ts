/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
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
import type { LabelStatement } from "../../../../model/javasyntax/statement/LabelStatement.ts";
import type { LambdaExpressionStatement } from "../../../../model/javasyntax/statement/LambdaExpressionStatement.ts";
import type { LocalVariableDeclarationStatement } from "../../../../model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import type { NoStatement } from "../../../../model/javasyntax/statement/NoStatement.ts";
import type { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { ReturnStatement } from "../../../../model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import type { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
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
import type { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";
import { ClassFileTryStatement } from "../model/javasyntax/statement/ClassFileTryStatement.ts";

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

export class MergeTryWithResourcesStatementVisitor extends AbstractJavaSyntaxVisitor {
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
    const tryStatements = requireJavaReference(statement.getTryStatements());

    this.safeAcceptListStatement(statement.getResources());
    tryStatements.accept(this);
    this.safeAcceptListStatement(statement.getCatchClauses());
    this.safeAccept(statement.getFinallyStatements());

    if (tryStatements.size() === 1) {
      const first = requireJavaReference(tryStatements.getFirst());

      if (first.isTryStatement()) {
        const outer = castClassFileTryStatement(statement);
        const inner = castClassFileTryStatement(first as TryStatement);
        const resources = inner.getResources();

        if (
          resources !== null &&
          resources !== undefined &&
          inner.getCatchClauses() == null &&
          inner.getFinallyStatements() == null
        ) {
          outer.setTryStatements(inner.getTryStatements());
          outer.addResources(resources);
        }
      }
    }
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
  public override visitStatements(list: Statements): void {
    this.acceptListStatement(list);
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
}
