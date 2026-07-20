/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";

export interface StatementVisitor<
  AssertStatementValue extends Statement = Statement,
  BreakStatementValue extends Statement = Statement,
  ByteCodeStatementValue extends Statement = Statement,
  CommentStatementValue extends Statement = Statement,
  ContinueStatementValue extends Statement = Statement,
  DoWhileStatementValue extends Statement = Statement,
  ExpressionStatementValue extends Statement = Statement,
  ForEachStatementValue extends Statement = Statement,
  ForStatementValue extends Statement = Statement,
  IfStatementValue extends Statement = Statement,
  IfElseStatementValue extends Statement = Statement,
  LabelStatementValue extends Statement = Statement,
  LambdaExpressionStatementValue extends Statement = Statement,
  LocalVariableDeclarationStatementValue extends Statement = Statement,
  NoStatementValue extends Statement = Statement,
  ReturnExpressionStatementValue extends Statement = Statement,
  ReturnStatementValue extends Statement = Statement,
  StatementsValue extends BaseStatement = BaseStatement,
  SwitchStatementValue extends Statement = Statement,
  SwitchStatementDefaultLabelValue extends Statement = Statement,
  SwitchStatementExpressionLabelValue extends Statement = Statement,
  SwitchStatementLabelBlockValue extends Statement = Statement,
  SwitchStatementMultiLabelsBlockValue extends Statement = Statement,
  SynchronizedStatementValue extends Statement = Statement,
  ThrowStatementValue extends Statement = Statement,
  TryStatementValue extends Statement = Statement,
  TryStatementResourceValue extends Statement = Statement,
  TryStatementCatchClauseValue extends Statement = Statement,
  TypeDeclarationStatementValue extends Statement = Statement,
  WhileStatementValue extends Statement = Statement,
> {
  visitAssertStatement(statement: AssertStatementValue): void;
  visitBreakStatement(statement: BreakStatementValue): void;
  visitByteCodeStatement(statement: ByteCodeStatementValue): void;
  visitCommentStatement(statement: CommentStatementValue): void;
  visitContinueStatement(statement: ContinueStatementValue): void;
  visitDoWhileStatement(statement: DoWhileStatementValue): void;
  visitExpressionStatement(statement: ExpressionStatementValue): void;
  visitForEachStatement(statement: ForEachStatementValue): void;
  visitForStatement(statement: ForStatementValue): void;
  visitIfStatement(statement: IfStatementValue): void;
  visitIfElseStatement(statement: IfElseStatementValue): void;
  visitLabelStatement(statement: LabelStatementValue): void;
  visitLambdaExpressionStatement(
    statement: LambdaExpressionStatementValue,
  ): void;
  visitLocalVariableDeclarationStatement(
    statement: LocalVariableDeclarationStatementValue,
  ): void;
  visitNoStatement(statement: NoStatementValue): void;
  visitReturnExpressionStatement(
    statement: ReturnExpressionStatementValue,
  ): void;
  visitReturnStatement(statement: ReturnStatementValue): void;
  visitStatements(statement: StatementsValue): void;
  visitSwitchStatement(statement: SwitchStatementValue): void;
  visitSwitchStatementDefaultLabel(
    statement: SwitchStatementDefaultLabelValue,
  ): void;
  visitSwitchStatementExpressionLabel(
    statement: SwitchStatementExpressionLabelValue,
  ): void;
  visitSwitchStatementLabelBlock(
    statement: SwitchStatementLabelBlockValue,
  ): void;
  visitSwitchStatementMultiLabelsBlock(
    statement: SwitchStatementMultiLabelsBlockValue,
  ): void;
  visitSynchronizedStatement(statement: SynchronizedStatementValue): void;
  visitThrowStatement(statement: ThrowStatementValue): void;
  visitTryStatement(statement: TryStatementValue): void;
  visitTryStatementResource(statement: TryStatementResourceValue): void;
  visitTryStatementCatchClause(
    statement: TryStatementCatchClauseValue,
  ): void;
  visitTypeDeclarationStatement(
    statement: TypeDeclarationStatementValue,
  ): void;
  visitWhileStatement(statement: WhileStatementValue): void;
}
