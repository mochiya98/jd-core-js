import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import { EndStatementsBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndStatementsBlockFragment.ts";
import { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { LineNumberTokensFragment } from "../../src/org/jd/core/v1/model/javafragment/LineNumberTokensFragment.ts";
import { StartStatementsBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsBlockFragment.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import type { LocalVariableDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclaration.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import type { LocalVariableDeclarators } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarators.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { AssertStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/AssertStatement.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { ByteCodeStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ByteCodeStatement.ts";
import { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { DoWhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/DoWhileStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { ForEachStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForEachStatement.ts";
import { ForStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForStatement.ts";
import { IfElseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfElseStatement.ts";
import { IfStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfStatement.ts";
import { LabelStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LabelStatement.ts";
import { LambdaExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LambdaExpressionStatement.ts";
import { LocalVariableDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import {
  SwitchStatement,
  SwitchStatementExpressionLabel,
  SwitchStatementLabelBlock,
  SwitchStatementMultiLabelsBlock,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import { SynchronizedStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/SynchronizedStatement.ts";
import { ThrowStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ThrowStatement.ts";
import {
  TryStatement,
  TryStatementCatchClause,
  TryStatementResource,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { TypeDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/TypeDeclarationStatement.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../src/org/jd/core/v1/model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../src/org/jd/core/v1/model/token/StartMarkerToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { StatementVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/StatementVisitor.ts";
import { TypeVisitorTokens } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/TypeVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class EmptyLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

export class ExposedStatementVisitor extends StatementVisitor {
  public constructor() {
    super(new EmptyLoader(), "sample/Main", 52, new ImportsFragment(1));
    this.currentInternalTypeName = "sample/Main";
  }

  public emit(statement: BaseStatement): DefaultList<Fragment> {
    this.fragments = this.createFragments();
    this.tokens = new TypeVisitorTokens(this);
    this.maxLineNumber = 0;
    statement.accept(this);
    return this.fragments;
  }

  public emitLambda(statement: LambdaExpressionStatement): string {
    this.fragments = this.createFragments();
    this.tokens = new TypeVisitorTokens(this);
    this.maxLineNumber = 0;
    statement.accept(this);
    return `${tokenSequence(this.currentTokens())}|fragments=${this.fragments.size()}`;
  }

  public failureRecord(statement: BaseStatement): string {
    this.fragments = this.createFragments();
    this.tokens = new TypeVisitorTokens(this);
    this.maxLineNumber = 0;
    try {
      statement.accept(this);
      return `none|fragments=${fragmentRecords(this.fragments)}|tokens=${tokenSequence(this.currentTokens())}`;
    } catch (error: unknown) {
      const name = error instanceof Error ? error.name : String(error);
      return `${name}|fragments=${fragmentRecords(this.fragments)}|tokens=${tokenSequence(this.currentTokens())}`;
    }
  }

  public override visitLocalVariableDeclaration(
    declaration: LocalVariableDeclaration,
  ): void {
    const tokens = this.currentTokens();
    if (declaration.isFinal()) {
      tokens.add(StatementVisitor.FINAL);
      tokens.add(TextToken.SPACE);
    }
    declaration.getType()?.acceptTypeVisitor(this);
    tokens.add(TextToken.SPACE);
    declaration.getLocalVariableDeclarators()?.accept(this);
  }

  public override visitLocalVariableDeclarator(
    declarator: LocalVariableDeclarator,
  ): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(declarator.getLineNumber());
    tokens.add(this.cachedText(declarator.getName()));
  }

  public override visitLocalVariableDeclarators(
    declarators: LocalVariableDeclarators,
  ): void {
    const size = declarators.size();
    if (size === 0) {
      return;
    }
    const iterator = declarators.iterator();
    iterator.next().accept(this);
    for (let index = 1; index < size; index += 1) {
      this.currentTokens().add(TextToken.COMMA_SPACE);
      iterator.next().accept(this);
    }
  }

  private cachedText(value: string | null): TextToken {
    return this.newTextToken(value);
  }
}

export function tokenRecord(token: Token): string {
  if (token instanceof LineNumberToken) {
    return `line:${token.getLineNumber()}`;
  }
  if (token instanceof KeywordToken) {
    return `keyword:${String(token.getKeyword())}`;
  }
  if (token instanceof StartBlockToken) {
    return `start-block:${String(token.getText())}`;
  }
  if (token instanceof EndBlockToken) {
    return `end-block:${String(token.getText())}`;
  }
  if (token instanceof StartMarkerToken) {
    return `start-marker:${token.getType()}`;
  }
  if (token instanceof EndMarkerToken) {
    return `end-marker:${token.getType()}`;
  }
  if (token instanceof NewLineToken) {
    return `newline:${token.getCount()}`;
  }
  if (token instanceof ReferenceToken) {
    return `reference:${String(token.getName())}`;
  }
  if (token instanceof TextToken) {
    return `text:${String(token.getText())}`;
  }
  return token.constructor.name;
}

export function tokenSequence(tokens: Iterable<Token>): string {
  return Array.from(tokens, tokenRecord).join(";");
}

export function fragmentRecords(fragments: Iterable<Fragment>): string {
  return Array.from(fragments, (fragment) => {
    if (fragment instanceof TokensFragment || fragment instanceof LineNumberTokensFragment) {
      return `${fragment.constructor.name}[${tokenSequence(fragment.getTokens())}]`;
    }
    return fragment.constructor.name;
  }).join(",");
}

export function statementBlockGroupRecords(fragments: Iterable<Fragment>): string {
  const groups = new Map<object, number>();
  const records: string[] = [];

  for (const fragment of fragments) {
    if (
      fragment instanceof StartStatementsBlockFragment ||
      fragment instanceof EndStatementsBlockFragment
    ) {
      const group = fragment.getGroup();
      let id = groups.get(group);
      if (id === undefined) {
        id = groups.size + 1;
        groups.set(group, id);
      }
      records.push(`${fragment.constructor.name}#${id}`);
    }
  }

  return records.join(",");
}

function failure(action: () => void): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : String(error);
  }
}

function local(name: string, lineNumber: number): LocalVariableReferenceExpression {
  return new LocalVariableReferenceExpression(lineNumber, PrimitiveType.TYPE_INT, name);
}

function record(statement: BaseStatement): string {
  return fragmentRecords(new ExposedStatementVisitor().emit(statement));
}

function recordWithGroups(statement: BaseStatement): string {
  const fragments = new ExposedStatementVisitor().emit(statement);
  return `${fragmentRecords(fragments)}|groups=${statementBlockGroupRecords(fragments)}`;
}

function repeatedCommentTokenIdentity(): boolean {
  const fragments = new ExposedStatementVisitor().emit(new CommentStatement("same\nsame"));
  const fragment = fragments.get(0) as TokensFragment;
  return fragment.getTokens().get(1) === fragment.getTokens().get(3);
}

export function observeStatementVisitor(): Map<string, string> {
  const observations = new Map<string, string>();
  observations.set(
    "keywords",
    [
      StatementVisitor.ASSERT,
      StatementVisitor.BREAK,
      StatementVisitor.CASE,
      StatementVisitor.CATCH,
      StatementVisitor.CONTINUE,
      StatementVisitor.DEFAULT,
      StatementVisitor.DO,
      StatementVisitor.ELSE,
      StatementVisitor.FINAL,
      StatementVisitor.FINALLY,
      StatementVisitor.FOR,
      StatementVisitor.IF,
      StatementVisitor.RETURN,
      StatementVisitor.SYNCHRONIZED,
      StatementVisitor.SWITCH,
      StatementVisitor.THROW,
      StatementVisitor.TRY,
      StatementVisitor.WHILE,
    ].map((token) => token.getKeyword()).join(",")
      + `|returnIdentity=${String(StatementVisitor.RETURN === TokensFragment.RETURN_SEMICOLON.getTokens().get(0))}`,
  );

  const declaration = new LocalVariableDeclarationStatement(
    PrimitiveType.TYPE_INT,
    new LocalVariableDeclarator(7, "value", null),
  );
  declaration.setFinal(true);
  observations.set(
    "simple",
    [
      record(new AssertStatement(local("condition", 1), local("message", 1))),
      record(new BreakStatement("outer")),
      record(new ContinueStatement(null)),
      record(new ExpressionStatement(local("effect", 5))),
      record(declaration),
      record(new ReturnExpressionStatement(8, local("result", 8))),
      record(ReturnStatement.RETURN),
      record(new ThrowStatement(local("failure", 9))),
      new ExposedStatementVisitor().emitLambda(new LambdaExpressionStatement(local("lambda", 10))),
    ].join("|"),
  );

  observations.set(
    "comments",
    [
      record(new CommentStatement("\nalpha\n\nbeta\n")),
      record(new ByteCodeStatement("\n\n")),
      failure(() => new ExposedStatementVisitor().emit(new CommentStatement(null))),
      `repeatedIdentity=${String(repeatedCommentTokenIdentity())}`,
    ].join("|"),
  );

  observations.set(
    "statements",
    record(new Statements(BreakStatement.BREAK, new ContinueStatement("loop"), ReturnStatement.RETURN)),
  );

  observations.set(
    "failures",
    [
      new ExposedStatementVisitor().failureRecord(new AssertStatement(null, null)),
      new ExposedStatementVisitor().failureRecord(new DoWhileStatement(null, null)),
      new ExposedStatementVisitor().failureRecord(new ExpressionStatement(null)),
      new ExposedStatementVisitor().failureRecord(new ForEachStatement(
        PrimitiveType.TYPE_INT,
        "item",
        null,
        null,
      )),
      new ExposedStatementVisitor().failureRecord(new LambdaExpressionStatement(null)),
      new ExposedStatementVisitor().failureRecord(new ReturnExpressionStatement(15, null)),
      new ExposedStatementVisitor().failureRecord(new ThrowStatement(null)),
      new ExposedStatementVisitor().failureRecord(new WhileStatement(null, null)),
      new ExposedStatementVisitor().failureRecord(new Statements(
        null as never,
        BreakStatement.BREAK,
      )),
      new ExposedStatementVisitor().failureRecord(new IfStatement(null, null)),
      new ExposedStatementVisitor().failureRecord(new IfElseStatement(
        local("condition", 50),
        null,
        BreakStatement.BREAK,
      )),
      new ExposedStatementVisitor().failureRecord(new IfElseStatement(
        local("condition", 50),
        BreakStatement.BREAK,
        null,
      )),
      new ExposedStatementVisitor().failureRecord(new SwitchStatement(
        local("selector", 51),
        null,
      )),
      new ExposedStatementVisitor().failureRecord(new SynchronizedStatement(null, null)),
    ].join("|"),
  );

  observations.set(
    "conditionals",
    [
      record(new IfStatement(local("condition", 20), null)),
      record(new IfStatement(local("condition", 20), NoStatement.NO_STATEMENT)),
      record(new IfStatement(local("condition", 20), BreakStatement.BREAK)),
      record(new IfStatement(
        local("condition", 20),
        new Statements(BreakStatement.BREAK, new ContinueStatement(null)),
      )),
      record(new IfStatement(
        local("condition", 20),
        new WhileStatement(local("nested", 21), BreakStatement.BREAK),
      )),
      recordWithGroups(new IfElseStatement(
        local("outer", 22),
        BreakStatement.BREAK,
        new Statements(new IfElseStatement(
          local("middle", 23),
          new ContinueStatement(null),
          new Statements(new IfStatement(
            local("inner", 24),
            ReturnStatement.RETURN,
          )),
        )),
      )),
      recordWithGroups(new IfElseStatement(
        local("plain", 25),
        BreakStatement.BREAK,
        new Statements(new ContinueStatement(null), ReturnStatement.RETURN),
      )),
    ].join("|"),
  );

  observations.set(
    "labels",
    [
      record(new LabelStatement("empty", null)),
      record(new LabelStatement("outer", BreakStatement.BREAK)),
    ].join("|"),
  );

  const switchBlocks = new DefaultList([
    new SwitchStatementLabelBlock(
      new SwitchStatementExpressionLabel(local("one", 30)),
      new Statements(BreakStatement.BREAK, new ContinueStatement(null)),
    ),
    new SwitchStatementMultiLabelsBlock(
      new DefaultList([
        new SwitchStatementExpressionLabel(local("two", 31)),
        SwitchStatement.DEFAULT_LABEL,
      ]),
      ReturnStatement.RETURN,
    ),
  ]);
  observations.set(
    "switches",
    [
      recordWithGroups(new SwitchStatement(
        local("selector", 29),
        new DefaultList(),
      )),
      recordWithGroups(new SwitchStatement(local("selector", 29), switchBlocks)),
      record(new SwitchStatementMultiLabelsBlock(
        new DefaultList(),
        BreakStatement.BREAK,
      )),
    ].join("|"),
  );

  observations.set(
    "synchronized",
    [
      record(new SynchronizedStatement(local("monitor", 40), null)),
      recordWithGroups(new SynchronizedStatement(
        local("monitor", 40),
        NoStatement.NO_STATEMENT,
      )),
      recordWithGroups(new SynchronizedStatement(
        local("monitor", 40),
        new Statements(BreakStatement.BREAK, new ContinueStatement(null)),
      )),
    ].join("|"),
  );

  const multiCatch = new TryStatementCatchClause(
    31,
    ObjectType.TYPE_RUNTIME_EXCEPTION,
    "failure",
    ContinueStatement.CONTINUE,
  );
  multiCatch.addType(ObjectType.TYPE_EXCEPTION);

  observations.set(
    "tries",
    [
      recordWithGroups(new TryStatement(
        BreakStatement.BREAK,
        new DefaultList([multiCatch]),
        BreakStatement.BREAK,
      )),
      recordWithGroups(new TryStatement(
        new DefaultList([
          new TryStatementResource(
            ObjectType.TYPE_STRING,
            "resource",
            local("source", 10),
          ),
        ]),
        BreakStatement.BREAK,
        null,
        null,
      )),
      recordWithGroups(new TryStatement(
        new DefaultList([
          new TryStatementResource(ObjectType.TYPE_STRING, "first", local("one", 11)),
          new TryStatementResource(ObjectType.TYPE_OBJECT, "second", local("two", 12)),
        ]),
        BreakStatement.BREAK,
        null,
        null,
      )),
      recordWithGroups(new TryStatement(
        BreakStatement.BREAK,
        new DefaultList([new TryStatementCatchClause(
          0,
          ObjectType.TYPE_RUNTIME_EXCEPTION,
          "empty",
          NoStatement.NO_STATEMENT,
        )]),
        null,
      )),
      recordWithGroups(new TryStatement(
        BreakStatement.BREAK,
        null,
        NoStatement.NO_STATEMENT,
      )),
    ].join("|"),
  );

  const nullResources = new DefaultList<TryStatementResource | null>();
  nullResources.add(null);
  const nullCatchClauses = new DefaultList<TryStatementCatchClause | null>();
  nullCatchClauses.add(null);
  observations.set(
    "tryFailures",
    [
      new ExposedStatementVisitor().failureRecord(new TryStatement(
        new DefaultList<TryStatementResource | null>(),
        BreakStatement.BREAK,
        null,
        null,
      )),
      new ExposedStatementVisitor().failureRecord(new TryStatement(
        nullResources,
        BreakStatement.BREAK,
        null,
        null,
      )),
      new ExposedStatementVisitor().failureRecord(new TryStatement(null, null, null)),
      new ExposedStatementVisitor().failureRecord(new TryStatement(
        BreakStatement.BREAK,
        nullCatchClauses,
        null,
      )),
      new ExposedStatementVisitor().failureRecord(new TryStatement(
        BreakStatement.BREAK,
        new DefaultList([new TryStatementCatchClause(
          0,
          null,
          "failure",
          BreakStatement.BREAK,
        )]),
        null,
      )),
      new ExposedStatementVisitor().failureRecord(new TryStatement(
        BreakStatement.BREAK,
        new DefaultList([new TryStatementCatchClause(
          0,
          ObjectType.TYPE_EXCEPTION,
          "failure",
          null,
        )]),
        null,
      )),
    ].join("|"),
  );

  observations.set(
    "typeDeclarations",
    [
      record(new TypeDeclarationStatement(
        new ClassDeclaration(0, "sample/Local", "Local", null),
      )),
      new ExposedStatementVisitor().failureRecord(new TypeDeclarationStatement(null)),
    ].join("|"),
  );

  observations.set(
    "loops",
    [
      record(new WhileStatement(local("condition", 11), null)),
      record(new WhileStatement(local("condition", 11), NoStatement.NO_STATEMENT)),
      record(new WhileStatement(local("condition", 11), BreakStatement.BREAK)),
      record(new WhileStatement(
        local("condition", 11),
        new Statements(BreakStatement.BREAK, new ContinueStatement(null)),
      )),
      record(new ForStatement(local("init", 12), null, null, null)),
      record(new ForEachStatement(
        PrimitiveType.TYPE_INT,
        "item",
        local("items", 13),
        null,
      )),
      record(new DoWhileStatement(local("condition", 14), BreakStatement.BREAK)),
    ].join("|"),
  );

  return observations;
}
