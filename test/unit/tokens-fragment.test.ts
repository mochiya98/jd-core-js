import assert from "node:assert/strict";
import test from "node:test";

import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class RecordingToken implements Token {
  private readonly marker: string;
  private readonly calls: string[];
  private readonly lineNumber: number | null;
  private readonly action: (() => void) | null;

  public constructor(
    marker: string,
    calls: string[],
    lineNumber: number | null = null,
    action: (() => void) | null = null,
  ) {
    this.marker = marker;
    this.calls = calls;
    this.lineNumber = lineNumber;
    this.action = action;
  }

  public accept(visitor: TokenVisitor): void {
    this.calls.push(this.marker);
    this.action?.();
    if (this.lineNumber !== null) {
      new LineNumberToken(this.lineNumber).accept(visitor);
    }
  }
}

class TokensFragmentProbe extends TokensFragment {
  public constructor(lineCount: number, tokens: DefaultList<Token>) {
    super(lineCount, tokens);
  }

  public replaceTokens(tokens: DefaultList<Token>): void {
    this.tokens = tokens;
  }
}

function javaVisitor(
  callback: (fragment: TokensFragment) => void,
): JavaFragmentVisitor {
  return {
    visitEndBodyFragment() {},
    visitEndBlockInParameterFragment() {},
    visitEndBlockFragment() {},
    visitEndBodyInParameterFragment() {},
    visitEndMovableJavaBlockFragment() {},
    visitEndSingleStatementBlockFragment() {},
    visitEndStatementsBlockFragment() {},
    visitImportsFragment() {},
    visitLineNumberTokensFragment() {},
    visitSpacerBetweenMembersFragment() {},
    visitSpacerFragment() {},
    visitSpaceSpacerFragment() {},
    visitStartBlockFragment() {},
    visitStartBodyFragment() {},
    visitStartMovableJavaBlockFragment() {},
    visitStartSingleStatementBlockFragment() {},
    visitStartStatementsBlockFragment() {},
    visitStartStatementsDoWhileBlockFragment() {},
    visitStartStatementsInfiniteForBlockFragment() {},
    visitStartStatementsInfiniteWhileBlockFragment() {},
    visitStartStatementsTryBlockFragment() {},
    visitTokensFragment: callback,
  };
}

test("retains the caller list and computes one immutable flexible bound", () => {
  const tokens = new DefaultList<Token>([
    new TextToken("before"),
    LineNumberToken.UNKNOWN_LINE_NUMBER,
    new NewLineToken(9),
    new LineNumberToken(17),
  ]);
  const fragment = new TokensFragment(tokens);

  assert.equal(fragment.getTokens(), tokens);
  assert.deepEqual(
    [
      fragment.getMinimalLineCount(),
      fragment.getInitialLineCount(),
      fragment.getLineCount(),
      fragment.getMaximalLineCount(),
      fragment.getWeight(),
      fragment.getLabel(),
      fragment.toString(),
    ],
    [
      2,
      2,
      2,
      2,
      0,
      "Tokens",
      "{minimal-line-count=2, maximal-line-count=2, initial-line-count=2, line-count=2, weight=0, label='Tokens'}",
    ],
  );

  const replacement = new TextToken("replacement");
  tokens.set(0, replacement);
  tokens.add(new LineNumberToken(23));
  assert.equal(fragment.getTokens().get(0), replacement);
  assert.equal(fragment.getTokens().size(), 5);
  assert.equal(fragment.getLineCount(), 2);
});

test("wraps varargs in order, visits every token, and preserves disabled assertions", () => {
  const calls: string[] = [];
  const first = new RecordingToken("a", calls, 3);
  const middle = new RecordingToken("b", calls);
  const last = new RecordingToken("c", calls, 0);
  const fragment = new TokensFragment(first, middle, last);

  assert.deepEqual(calls, ["a", "b", "c"]);
  assert.equal(fragment.getTokens().size(), 3);
  assert.equal(fragment.getTokens().get(0), first);
  assert.equal(fragment.getTokens().get(1), middle);
  assert.equal(fragment.getTokens().get(2), last);
  assert.equal(fragment.getLineCount(), 2);
  assert.equal(new TokensFragment().getLineCount(), 0);
  assert.equal(
    new TokensFragment(new LineNumberToken(99)).getLineCount(),
    1,
  );
});

test("preserves the subclass constructor and protected mutable token field", () => {
  const original = new DefaultList<Token>([TextToken.COMMA]);
  const probe = new TokensFragmentProbe(0x1_0000_0001, original);
  const replacement = new DefaultList<Token>([TextToken.SEMICOLON]);

  assert.deepEqual(
    [
      probe.getMinimalLineCount(),
      probe.getInitialLineCount(),
      probe.getLineCount(),
      probe.getMaximalLineCount(),
      probe.getTokens() === original,
    ],
    [1, 1, 1, 1, true],
  );

  probe.replaceTokens(replacement);
  assert.equal(probe.getTokens(), replacement);
  assert.equal(probe.getLineCount(), 1);
});

test("exposes six distinct shared fragments with exact token identities", () => {
  const fragments = [
    TokensFragment.COMMA,
    TokensFragment.SEMICOLON,
    TokensFragment.START_DECLARATION_OR_STATEMENT_BLOCK,
    TokensFragment.END_DECLARATION_OR_STATEMENT_BLOCK,
    TokensFragment.END_DECLARATION_OR_STATEMENT_BLOCK_SEMICOLON,
    TokensFragment.RETURN_SEMICOLON,
  ] as const;

  assert.equal(new Set(fragments).size, 6);
  assert.equal(new Set(fragments.map((fragment) => fragment.getTokens())).size, 6);
  assert.deepEqual(
    fragments.map((fragment) => fragment.getTokens().size()),
    [1, 1, 1, 1, 2, 2],
  );
  assert.equal(fragments[0].getTokens().get(0), TextToken.COMMA);
  assert.equal(fragments[1].getTokens().get(0), TextToken.SEMICOLON);
  assert.equal(
    fragments[2].getTokens().get(0),
    StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK,
  );
  assert.equal(
    fragments[3].getTokens().get(0),
    EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
  );
  assert.equal(
    fragments[4].getTokens().get(0),
    EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
  );
  assert.equal(fragments[4].getTokens().get(1), TextToken.SEMICOLON);

  const returnToken = fragments[5].getTokens().get(0);
  assert.ok(returnToken instanceof KeywordToken);
  assert.equal(returnToken.getKeyword(), "return");
  assert.equal(fragments[5].getTokens().get(1), TextToken.SEMICOLON);
  assert.deepEqual(
    fragments.map((fragment) => fragment.getLineCount()),
    [0, 0, 0, 0, 0, 0],
  );
});

test("preserves list/token failure timing and exact dual dispatch", () => {
  assert.throws(
    () => new TokensFragment(null as unknown as DefaultList<Token>),
    TypeError,
  );
  assert.throws(
    () => new TokensFragment(new DefaultList<Token>([null as unknown as Token])),
    TypeError,
  );

  const mutatingTokens = new DefaultList<Token>();
  mutatingTokens.add(new RecordingToken("first", []));
  mutatingTokens.add(
    new RecordingToken("clear", [], null, () => mutatingTokens.clear()),
  );
  assert.throws(
    () => new TokensFragment(mutatingTokens),
    (error: unknown) =>
      error instanceof Error && error.name === "ConcurrentModificationException",
  );

  const fragment = new TokensFragment(TextToken.COMMA);
  const calls: Array<[string, TokensFragment]> = [];
  const fragmentVisitor: FragmentVisitor = {
    visitFlexibleFragment(value) {
      calls.push(["FlexibleFragment", value as TokensFragment]);
    },
    visitEndFlexibleBlockFragment() {},
    visitEndMovableBlockFragment() {},
    visitSpacerBetweenMovableBlocksFragment() {},
    visitStartFlexibleBlockFragment() {},
    visitStartMovableBlockFragment() {},
    visitFixedFragment() {},
  };

  fragment.accept(fragmentVisitor);
  fragment.accept(javaVisitor((value) => calls.push(["TokensFragment", value])));

  assert.deepEqual(calls, [
    ["FlexibleFragment", fragment],
    ["TokensFragment", fragment],
  ]);
  assert.throws(() => fragment.accept(null as unknown as FragmentVisitor), TypeError);
  assert.throws(() => fragment.accept(null as unknown as JavaFragmentVisitor), TypeError);
});
