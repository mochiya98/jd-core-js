/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export abstract class AbstractNopStatementVisitor<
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
> implements
    StatementVisitor<
      AssertStatementValue,
      BreakStatementValue,
      ByteCodeStatementValue,
      CommentStatementValue,
      ContinueStatementValue,
      DoWhileStatementValue,
      ExpressionStatementValue,
      ForEachStatementValue,
      ForStatementValue,
      IfStatementValue,
      IfElseStatementValue,
      LabelStatementValue,
      LambdaExpressionStatementValue,
      LocalVariableDeclarationStatementValue,
      NoStatementValue,
      ReturnExpressionStatementValue,
      ReturnStatementValue,
      StatementsValue,
      SwitchStatementValue,
      SwitchStatementDefaultLabelValue,
      SwitchStatementExpressionLabelValue,
      SwitchStatementLabelBlockValue,
      SwitchStatementMultiLabelsBlockValue,
      SynchronizedStatementValue,
      ThrowStatementValue,
      TryStatementValue,
      TryStatementResourceValue,
      TryStatementCatchClauseValue,
      TypeDeclarationStatementValue,
      WhileStatementValue
    >
{
  public visitAssertStatement(_statement: AssertStatementValue): void {}
  public visitBreakStatement(_statement: BreakStatementValue): void {}
  public visitByteCodeStatement(_statement: ByteCodeStatementValue): void {}
  public visitCommentStatement(_statement: CommentStatementValue): void {}
  public visitContinueStatement(_statement: ContinueStatementValue): void {}
  public visitDoWhileStatement(_statement: DoWhileStatementValue): void {}
  public visitExpressionStatement(
    _statement: ExpressionStatementValue,
  ): void {}
  public visitForEachStatement(_statement: ForEachStatementValue): void {}
  public visitForStatement(_statement: ForStatementValue): void {}
  public visitIfStatement(_statement: IfStatementValue): void {}
  public visitIfElseStatement(_statement: IfElseStatementValue): void {}
  public visitLabelStatement(_statement: LabelStatementValue): void {}
  public visitLambdaExpressionStatement(
    _statement: LambdaExpressionStatementValue,
  ): void {}
  public visitLocalVariableDeclarationStatement(
    _statement: LocalVariableDeclarationStatementValue,
  ): void {}
  public visitNoStatement(_statement: NoStatementValue): void {}
  public visitReturnExpressionStatement(
    _statement: ReturnExpressionStatementValue,
  ): void {}
  public visitReturnStatement(_statement: ReturnStatementValue): void {}
  public visitStatements(_statement: StatementsValue): void {}
  public visitSwitchStatement(_statement: SwitchStatementValue): void {}
  public visitSwitchStatementDefaultLabel(
    _statement: SwitchStatementDefaultLabelValue,
  ): void {}
  public visitSwitchStatementExpressionLabel(
    _statement: SwitchStatementExpressionLabelValue,
  ): void {}
  public visitSwitchStatementLabelBlock(
    _statement: SwitchStatementLabelBlockValue,
  ): void {}
  public visitSwitchStatementMultiLabelsBlock(
    _statement: SwitchStatementMultiLabelsBlockValue,
  ): void {}
  public visitSynchronizedStatement(
    _statement: SynchronizedStatementValue,
  ): void {}
  public visitThrowStatement(_statement: ThrowStatementValue): void {}
  public visitTryStatement(_statement: TryStatementValue): void {}
  public visitTryStatementResource(
    _statement: TryStatementResourceValue,
  ): void {}
  public visitTryStatementCatchClause(
    _statement: TryStatementCatchClauseValue,
  ): void {}
  public visitTypeDeclarationStatement(
    _statement: TypeDeclarationStatementValue,
  ): void {}
  public visitWhileStatement(_statement: WhileStatementValue): void {}
}
