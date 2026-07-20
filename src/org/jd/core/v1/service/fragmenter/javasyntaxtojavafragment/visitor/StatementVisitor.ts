/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Loader } from "../../../../api/loader/Loader.ts";
import { UNKNOWN_LINE_NUMBER } from "../../../../api/printer/Printer.ts";
import { ImportsFragment } from "../../../../model/javafragment/ImportsFragment.ts";
import { TokensFragment } from "../../../../model/javafragment/TokensFragment.ts";
import type { StartStatementsBlockFragmentGroup } from "../../../../model/javafragment/StartStatementsBlockFragment.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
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
import type { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { ReturnStatement } from "../../../../model/javasyntax/statement/ReturnStatement.ts";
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
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import { EndBlockToken } from "../../../../model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../../../model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../../../model/token/KeywordToken.ts";
import { NewLineToken } from "../../../../model/token/NewLineToken.ts";
import { StartBlockToken } from "../../../../model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../../../model/token/StartMarkerToken.ts";
import { TextToken } from "../../../../model/token/TextToken.ts";
import type { DefaultList } from "../../../../util/DefaultList.ts";
import { JavaFragmentFactory } from "../util/JavaFragmentFactory.ts";
import { ExpressionVisitor } from "./ExpressionVisitor.ts";
import { TypeVisitorTokens } from "./TypeVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function javaRequire<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

export class StatementVisitor extends ExpressionVisitor {
  public static readonly ASSERT = new KeywordToken("assert");
  public static readonly BREAK = new KeywordToken("break");
  public static readonly CASE = new KeywordToken("case");
  public static readonly CATCH = new KeywordToken("catch");
  public static readonly CONTINUE = new KeywordToken("continue");
  public static readonly DEFAULT = new KeywordToken("default");
  public static readonly DO = new KeywordToken("do");
  public static readonly ELSE = new KeywordToken("else");
  public static readonly FINAL = new KeywordToken("final");
  public static readonly FINALLY = new KeywordToken("finally");
  public static readonly FOR = new KeywordToken("for");
  public static readonly IF = new KeywordToken("if");
  public static readonly RETURN =
    TokensFragment.RETURN_SEMICOLON.getTokens().get(0) as KeywordToken;
  public static readonly STRICT = new KeywordToken("strictfp");
  public static readonly SYNCHRONIZED = new KeywordToken("synchronized");
  public static readonly SWITCH = new KeywordToken("switch");
  public static readonly THROW = new KeywordToken("throw");
  public static readonly TRANSIENT = new KeywordToken("transient");
  public static readonly TRY = new KeywordToken("try");
  public static readonly VOLATILE = new KeywordToken("volatile");
  public static readonly WHILE = new KeywordToken("while");

  public constructor(
    loader: Loader,
    mainInternalTypeName: string,
    majorVersion: number,
    importsFragment: ImportsFragment,
  ) {
    super(loader, mainInternalTypeName, majorVersion, importsFragment);
  }

  public override visitAssertStatement(statement: AssertStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);
    tokens.add(StatementVisitor.ASSERT);
    tokens.add(TextToken.SPACE);
    javaRequire(statement.getCondition()).accept(this);

    const message = statement.getMessage();
    if (message !== null) {
      tokens.add(TextToken.SPACE_COLON_SPACE);
      message.accept(this);
    }

    tokens.add(TextToken.SEMICOLON);
    tokens.add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
    this.fragments.addTokensFragment(tokens);
  }

  public override visitBreakStatement(statement: BreakStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.BREAK);

    const label = statement.getLabel();
    if (label !== null) {
      tokens.add(TextToken.SPACE);
      tokens.add(this.newTextToken(label));
    }

    tokens.add(TextToken.SEMICOLON);
    this.fragments.addTokensFragment(tokens);
  }

  public override visitByteCodeStatement(statement: ByteCodeStatement): void {
    this.visitComment(statement.getText());
  }

  public override visitCommentStatement(statement: CommentStatement): void {
    this.visitComment(statement.getText());
  }

  protected visitComment(text: string | null): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StartMarkerToken.COMMENT);

    for (const token of javaRequire(text).split("\n").filter((value) => value.length > 0)) {
      tokens.add(new TextToken(token));
      tokens.add(NewLineToken.NEWLINE_1);
    }

    tokens.remove(tokens.size() - 1);
    tokens.add(EndMarkerToken.COMMENT);
    this.fragments.addTokensFragment(tokens);
  }

  public override visitContinueStatement(statement: ContinueStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.CONTINUE);

    const label = statement.getLabel();
    if (label !== null) {
      tokens.add(TextToken.SPACE);
      tokens.add(this.newTextToken(label));
    }

    tokens.add(TextToken.SEMICOLON);
    this.fragments.addTokensFragment(tokens);
  }

  public override visitDoWhileStatement(statement: DoWhileStatement): void {
    const group = JavaFragmentFactory.addStartStatementsDoWhileBlock(this.fragments);

    this.safeAccept(statement.getStatements() as BaseStatement | null);

    JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);

    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.WHILE);
    tokens.add(TextToken.SPACE);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);
    javaRequire(statement.getCondition()).accept(this);
    tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
    tokens.add(TextToken.SEMICOLON);
    this.fragments.addTokensFragment(tokens);
  }

  public override visitExpressionStatement(statement: ExpressionStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);
    javaRequire(statement.getExpression()).accept(this);
    this.currentTokens().add(TextToken.SEMICOLON);
    this.currentTokens().add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
    this.fragments.addTokensFragment(this.currentTokens());
  }

  public override visitForStatement(statement: ForStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.FOR);
    tokens.add(TextToken.SPACE);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);

    this.safeAccept(statement.getDeclaration());
    this.safeAccept(statement.getInit() as BaseExpression | null);

    const condition = statement.getCondition() as Expression | null;
    if (condition === null) {
      this.currentTokens().add(TextToken.SEMICOLON);
    } else {
      this.currentTokens().add(TextToken.SEMICOLON_SPACE);
      condition.accept(this);
    }

    const update = statement.getUpdate() as BaseExpression | null;
    if (update === null) {
      this.currentTokens().add(TextToken.SEMICOLON);
    } else {
      this.currentTokens().add(TextToken.SEMICOLON_SPACE);
      update.accept(this);
    }

    this.visitLoopStatements(statement.getStatements() as BaseStatement | null);
  }

  public override visitForEachStatement(statement: ForEachStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.FOR);
    tokens.add(TextToken.SPACE);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);

    const type = javaRequire(statement.getType()) as BaseType;
    type.acceptTypeVisitor(this);

    tokens.add(TextToken.SPACE);
    tokens.add(this.newTextToken(statement.getName()));
    tokens.add(TextToken.SPACE_COLON_SPACE);
    javaRequire(statement.getExpression()).accept(this);

    this.visitLoopStatements(statement.getStatements() as BaseStatement | null);
  }

  protected visitLoopStatements(statements: BaseStatement | null): void {
    const tokens = this.currentTokens();
    tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
    this.fragments.addTokensFragment(tokens);

    if (statements === null) {
      tokens.add(TextToken.SEMICOLON);
      return;
    }

    const previousFragments = this.fragments;
    this.fragments = this.createFragments();
    statements.accept(this);

    switch (this.fragments.size()) {
      case 0:
        this.currentTokens().add(TextToken.SEMICOLON);
        break;
      case 1: {
        const start = JavaFragmentFactory.addStartSingleStatementBlock(previousFragments);
        previousFragments.addAll(this.fragments);
        JavaFragmentFactory.addEndSingleStatementBlock(previousFragments, start);
        break;
      }
      default: {
        const group = JavaFragmentFactory.addStartStatementsBlock(previousFragments);
        previousFragments.addAll(this.fragments);
        JavaFragmentFactory.addEndStatementsBlock(previousFragments, group);
        break;
      }
    }

    this.fragments = previousFragments;
  }

  public override visitIfStatement(statement: IfStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.IF);
    tokens.add(TextToken.SPACE);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);
    javaRequire(statement.getCondition()).accept(this);
    tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
    this.fragments.addTokensFragment(tokens);

    const statements = statement.getStatements() as BaseStatement | null;
    if (statements === null) {
      this.fragments.add(TokensFragment.SEMICOLON);
      return;
    }

    const previousFragments = this.fragments;
    this.fragments = this.createFragments();
    statements.accept(this);

    switch (statements.size()) {
      case 0:
        previousFragments.add(TokensFragment.SEMICOLON);
        break;
      case 1: {
        const start = JavaFragmentFactory.addStartSingleStatementBlock(previousFragments);
        previousFragments.addAll(this.fragments);
        JavaFragmentFactory.addEndSingleStatementBlock(previousFragments, start);
        break;
      }
      default: {
        const group = JavaFragmentFactory.addStartStatementsBlock(previousFragments);
        previousFragments.addAll(this.fragments);
        JavaFragmentFactory.addEndStatementsBlock(previousFragments, group);
        break;
      }
    }

    this.fragments = previousFragments;
  }

  public override visitIfElseStatement(statement: IfElseStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.IF);
    tokens.add(TextToken.SPACE);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);
    javaRequire(statement.getCondition()).accept(this);
    tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
    this.fragments.addTokensFragment(tokens);

    const group = JavaFragmentFactory.addStartStatementsBlock(this.fragments);
    javaRequire(statement.getStatements() as BaseStatement | null).accept(this);
    JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);
    this.visitElseStatements(
      statement.getElseStatements() as BaseStatement | null,
      group,
    );
  }

  protected visitElseStatements(
    elseStatements: BaseStatement | null,
    group: StartStatementsBlockFragmentGroup,
  ): void {
    const requiredElseStatements = javaRequire(elseStatements);
    let statementList = requiredElseStatements;

    if (requiredElseStatements.isList() && requiredElseStatements.size() === 1) {
      statementList = requiredElseStatements.getFirst() as BaseStatement;
    }

    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.ELSE);

    if (statementList.isIfElseStatement()) {
      tokens.add(TextToken.SPACE);
      tokens.add(StatementVisitor.IF);
      tokens.add(TextToken.SPACE);
      tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);
      javaRequire(statementList.getCondition()).accept(this);
      tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
      this.fragments.addTokensFragment(tokens);

      JavaFragmentFactory.addStartStatementsBlock(this.fragments, group);
      javaRequire(statementList.getStatements() as BaseStatement | null).accept(this);
      JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);
      this.visitElseStatements(
        statementList.getElseStatements() as BaseStatement | null,
        group,
      );
    } else if (statementList.isIfStatement()) {
      tokens.add(TextToken.SPACE);
      tokens.add(StatementVisitor.IF);
      tokens.add(TextToken.SPACE);
      tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);
      javaRequire(statementList.getCondition()).accept(this);
      tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
      this.fragments.addTokensFragment(tokens);

      JavaFragmentFactory.addStartStatementsBlock(this.fragments, group);
      javaRequire(statementList.getStatements() as BaseStatement | null).accept(this);
      JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);
    } else {
      this.fragments.addTokensFragment(tokens);
      JavaFragmentFactory.addStartStatementsBlock(this.fragments, group);
      requiredElseStatements.accept(this);
      JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);
    }
  }

  public override visitLabelStatement(statement: LabelStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(this.newTextToken(statement.getLabel()));
    tokens.add(TextToken.COLON);

    const nestedStatement = statement.getStatement();
    if (nestedStatement === null) {
      this.fragments.addTokensFragment(tokens);
    } else {
      tokens.add(TextToken.SPACE);
      this.fragments.addTokensFragment(tokens);
      nestedStatement.accept(this);
    }
  }

  public override visitLambdaExpressionStatement(statement: LambdaExpressionStatement): void {
    javaRequire(statement.getExpression()).accept(this);
  }

  public override visitLocalVariableDeclarationStatement(
    statement: LocalVariableDeclarationStatement,
  ): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);

    if (statement.isFinal()) {
      tokens.add(StatementVisitor.FINAL);
      tokens.add(TextToken.SPACE);
    }

    const type = javaRequire(statement.getType()) as BaseType;
    type.acceptTypeVisitor(this);
    tokens.add(TextToken.SPACE);
    javaRequire(statement.getLocalVariableDeclarators()).accept(this);
    this.currentTokens().add(TextToken.SEMICOLON);
    this.currentTokens().add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
    this.fragments.addTokensFragment(this.currentTokens());
  }

  public override visitReturnExpressionStatement(
    statement: ReturnExpressionStatement,
  ): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);
    tokens.addLineNumberToken(statement.getLineNumber());
    tokens.add(StatementVisitor.RETURN);
    tokens.add(TextToken.SPACE);
    javaRequire(statement.getExpression()).accept(this);
    this.currentTokens().add(TextToken.SEMICOLON);
    this.currentTokens().add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
    this.fragments.addTokensFragment(this.currentTokens());
  }

  public override visitReturnStatement(_statement: ReturnStatement): void {
    this.fragments.add(TokensFragment.RETURN_SEMICOLON);
  }

  public override visitStatements(list: Statements): void {
    const size = list.size();
    if (size === 0) {
      return;
    }

    const iterator = list.iterator();
    javaRequire(iterator.next()).accept(this);

    for (let index = 1; index < size; index += 1) {
      JavaFragmentFactory.addSpacerBetweenStatements(this.fragments);
      javaRequire(iterator.next()).accept(this);
    }
  }

  public override visitSwitchStatement(statement: SwitchStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.SWITCH);
    tokens.add(TextToken.SPACE);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);
    javaRequire(statement.getCondition()).accept(this);
    tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
    this.fragments.addTokensFragment(tokens);

    const group = JavaFragmentFactory.addStartStatementsBlock(this.fragments);
    const iterator = javaRequire(statement.getBlocks()).iterator();

    if (iterator.hasNext()) {
      javaRequire(iterator.next()).accept(this);

      while (iterator.hasNext()) {
        JavaFragmentFactory.addSpacerBetweenSwitchLabelBlock(this.fragments);
        javaRequire(iterator.next()).accept(this);
      }
    }

    JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);
    JavaFragmentFactory.addSpacerAfterEndStatementsBlock(this.fragments);
  }

  public override visitSwitchStatementLabelBlock(
    statement: SwitchStatementLabelBlock,
  ): void {
    javaRequire(statement.getLabel()).accept(this);
    JavaFragmentFactory.addSpacerAfterSwitchLabel(this.fragments);
    javaRequire(statement.getStatements() as BaseStatement | null).accept(this);
    JavaFragmentFactory.addSpacerAfterSwitchBlock(this.fragments);
  }

  public override visitSwitchStatementDefaultLabel(
    _statement: SwitchStatementDefaultLabel,
  ): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.DEFAULT);
    tokens.add(TextToken.COLON);
    this.fragments.addTokensFragment(tokens);
  }

  public override visitSwitchStatementExpressionLabel(
    statement: SwitchStatementExpressionLabel,
  ): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.CASE);
    tokens.add(TextToken.SPACE);
    javaRequire(statement.getExpression()).accept(this);
    tokens.add(TextToken.COLON);
    this.fragments.addTokensFragment(tokens);
  }

  public override visitSwitchStatementMultiLabelsBlock(
    statement: SwitchStatementMultiLabelsBlock,
  ): void {
    const iterator = javaRequire(statement.getLabels()).iterator();

    if (iterator.hasNext()) {
      javaRequire(iterator.next()).accept(this);

      while (iterator.hasNext()) {
        JavaFragmentFactory.addSpacerBetweenSwitchLabels(this.fragments);
        javaRequire(iterator.next()).accept(this);
      }
    }

    JavaFragmentFactory.addSpacerAfterSwitchLabel(this.fragments);
    javaRequire(statement.getStatements() as BaseStatement | null).accept(this);
    JavaFragmentFactory.addSpacerAfterSwitchBlock(this.fragments);
  }

  public override visitSynchronizedStatement(statement: SynchronizedStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.SYNCHRONIZED);
    tokens.add(TextToken.SPACE);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);
    javaRequire(statement.getMonitor()).accept(this);
    tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);

    const statements = statement.getStatements() as BaseStatement | null;
    if (statements === null) {
      tokens.add(TextToken.SPACE);
      tokens.add(TextToken.LEFTRIGHTCURLYBRACKETS);
      this.fragments.addTokensFragment(tokens);
    } else {
      this.fragments.addTokensFragment(tokens);
      const group = JavaFragmentFactory.addStartStatementsBlock(this.fragments);
      statements.accept(this);
      JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);
    }
  }

  public override visitThrowStatement(statement: ThrowStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);
    tokens.add(StatementVisitor.THROW);
    tokens.add(TextToken.SPACE);
    javaRequire(statement.getExpression()).accept(this);
    tokens.add(TextToken.SEMICOLON);
    tokens.add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
    this.fragments.addTokensFragment(tokens);
  }

  public override visitTryStatement(statement: TryStatement): void {
    const resources = statement.getResources() as unknown as
      | DefaultList<TryStatementResource | null>
      | null;
    let group: StartStatementsBlockFragmentGroup;

    if (resources === null) {
      group = JavaFragmentFactory.addStartStatementsTryBlock(this.fragments);
    } else {
      const size = resources.size();
      this.tokens = new TypeVisitorTokens(this);
      const tokens = this.currentTokens();
      tokens.add(StatementVisitor.TRY);
      if (size === 1) {
        tokens.add(TextToken.SPACE);
      }
      tokens.add(StartBlockToken.START_RESOURCES_BLOCK);

      javaRequire(resources.get(0)).accept(this);

      for (let index = 1; index < size; index += 1) {
        tokens.add(TextToken.SEMICOLON_SPACE);
        javaRequire(resources.get(index)).accept(this);
      }

      tokens.add(EndBlockToken.END_RESOURCES_BLOCK);
      this.fragments.addTokensFragment(tokens);
      group = JavaFragmentFactory.addStartStatementsBlock(this.fragments);
    }

    this.visitTryStatementBody(statement, group);
  }

  public override visitTryStatementResource(resource: TryStatementResource): void {
    const tokens = this.currentTokens();
    const expression = javaRequire(resource.getExpression());
    tokens.addLineNumberToken(expression);

    const type = javaRequire(resource.getType()) as BaseType;
    type.acceptTypeVisitor(this);
    tokens.add(TextToken.SPACE);
    tokens.add(this.newTextToken(resource.getName()));
    tokens.add(TextToken.SPACE_EQUAL_SPACE);
    expression.accept(this);
  }

  protected visitTryStatementBody(
    statement: TryStatement,
    group: StartStatementsBlockFragmentGroup,
  ): void {
    let fragmentCount1 = this.fragments.size();
    let fragmentCount2 = fragmentCount1;

    javaRequire(statement.getTryStatements() as BaseStatement | null).accept(this);

    const catchClauses = statement.getCatchClauses() as unknown as
      | DefaultList<TryStatementCatchClause | null>
      | null;
    if (catchClauses !== null) {
      for (const nullableCatchClause of catchClauses) {
        JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);
        const catchClause = javaRequire(nullableCatchClause);

        this.tokens = new TypeVisitorTokens(this);
        const tokens = this.currentTokens();
        tokens.add(StatementVisitor.CATCH);
        tokens.add(TextToken.SPACE_LEFTROUNDBRACKET);
        javaRequire(catchClause.getType()).acceptTypeVisitor(this);

        const otherTypes = catchClause.getOtherTypes() as unknown as
          | DefaultList<BaseType | null>
          | null;
        if (otherTypes !== null) {
          for (const otherType of otherTypes) {
            tokens.add(TextToken.VERTICALLINE);
            javaRequire(otherType).acceptTypeVisitor(this);
          }
        }

        tokens.add(TextToken.SPACE);
        tokens.add(this.newTextToken(catchClause.getName()));
        tokens.add(TextToken.RIGHTROUNDBRACKET);

        const lineNumber = catchClause.getLineNumber();
        if (lineNumber === UNKNOWN_LINE_NUMBER) {
          this.fragments.addTokensFragment(tokens);
        } else {
          tokens.addLineNumberToken(lineNumber);
          this.fragments.addTokensFragment(tokens);
        }

        fragmentCount1 = this.fragments.size();
        JavaFragmentFactory.addStartStatementsBlock(this.fragments, group);
        fragmentCount2 = this.fragments.size();
        javaRequire(catchClause.getStatements() as BaseStatement | null).accept(this);
      }
    }

    const finallyStatements = statement.getFinallyStatements() as BaseStatement | null;
    if (finallyStatements !== null) {
      JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);

      this.tokens = new TypeVisitorTokens(this);
      const tokens = this.currentTokens();
      tokens.add(StatementVisitor.FINALLY);
      this.fragments.addTokensFragment(tokens);

      fragmentCount1 = this.fragments.size();
      JavaFragmentFactory.addStartStatementsBlock(this.fragments, group);
      fragmentCount2 = this.fragments.size();
      finallyStatements.accept(this);
    }

    if (fragmentCount2 === this.fragments.size()) {
      for (let index = fragmentCount1; index < fragmentCount2; index += 1) {
        this.fragments.remove(fragmentCount1);
      }
      const tokens = this.currentTokens();
      tokens.add(TextToken.SPACE);
      tokens.add(TextToken.LEFTRIGHTCURLYBRACKETS);
    } else {
      JavaFragmentFactory.addEndStatementsBlock(this.fragments, group);
    }
  }

  public override visitTypeDeclarationStatement(
    statement: TypeDeclarationStatement,
  ): void {
    javaRequire(statement.getTypeDeclaration()).accept(this);
    this.fragments.add(TokensFragment.SEMICOLON);
  }

  public override visitWhileStatement(statement: WhileStatement): void {
    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(StatementVisitor.WHILE);
    tokens.add(TextToken.SPACE);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);
    javaRequire(statement.getCondition()).accept(this);
    this.visitLoopStatements(statement.getStatements() as BaseStatement | null);
  }
}
