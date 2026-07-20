import assert from "node:assert/strict";
import test from "node:test";

import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";
import { LineNumberTokensFragment } from "../../src/org/jd/core/v1/model/javafragment/LineNumberTokensFragment.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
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

function javaVisitor(
  callback: (fragment: LineNumberTokensFragment) => void,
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
    visitLineNumberTokensFragment: callback,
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
    visitTokensFragment() {},
  };
}

test("retains the caller list and computes fixed bounds from token occurrence order", () => {
  const tokens = new DefaultList<Token>([
    new TextToken("before"),
    new NewLineToken(9),
    NewLineToken.NEWLINE_2,
    new LineNumberToken(10),
    new TextToken("middle"),
    new LineNumberToken(20),
    new NewLineToken(99),
  ]);

  const fragment = new LineNumberTokensFragment(tokens);

  assert.equal(fragment.getTokens(), tokens);
  assert.equal(fragment.getFirstLineNumber(), 8);
  assert.equal(fragment.getLastLineNumber(), 21);
  assert.equal(fragment.toString(), "{first-line-number=8, last-line-number=21}");

  const replacement = new TextToken("replacement");
  tokens.set(0, replacement);
  assert.equal(fragment.getTokens().get(0), replacement);
  assert.equal(fragment.getFirstLineNumber(), 8);
  assert.equal(fragment.getLastLineNumber(), 21);
});

test("wraps varargs in an ordered token list and preserves disabled assertions", () => {
  const first = new TextToken("first");
  const line = new LineNumberToken(4);
  const fragment = new LineNumberTokensFragment(first, line);

  assert.equal(fragment.getTokens().size(), 2);
  assert.equal(fragment.getTokens().get(0), first);
  assert.equal(fragment.getTokens().get(1), line);

  const empty = new LineNumberTokensFragment();
  assert.equal(empty.getFirstLineNumber(), 0);
  assert.equal(empty.getLastLineNumber(), 0);

  const unknownOnly = new LineNumberTokensFragment(
    LineNumberToken.UNKNOWN_LINE_NUMBER,
  );
  assert.equal(unknownOnly.getFirstLineNumber(), 0);
  assert.equal(unknownOnly.getLastLineNumber(), 0);
});

test("uses signed Java int arithmetic and short-circuits both directional scans", () => {
  const overflowFirst = new LineNumberTokensFragment(
    NewLineToken.NEWLINE_1,
    new LineNumberToken(-2_147_483_648),
  );
  assert.equal(overflowFirst.getFirstLineNumber(), 2_147_483_647);

  const overflowLast = new LineNumberTokensFragment(
    new LineNumberToken(2_147_483_647),
    NewLineToken.NEWLINE_1,
  );
  assert.equal(overflowLast.getLastLineNumber(), -2_147_483_648);

  const calls: string[] = [];
  const tokens = new DefaultList<Token>([
    new RecordingToken("a", calls),
    new RecordingToken("b", calls, 7),
    new RecordingToken("c", calls),
    new RecordingToken("d", calls, 9),
    new RecordingToken("e", calls),
  ]);
  const fragment = new LineNumberTokensFragment(tokens);

  assert.deepEqual(calls, ["a", "b", "e", "d"]);
  assert.equal(fragment.getFirstLineNumber(), 7);
  assert.equal(fragment.getLastLineNumber(), 9);
});

test("preserves null/index failure timing and exact dual dispatch", () => {
  assert.throws(
    () => new LineNumberTokensFragment(null as unknown as DefaultList<Token>),
    TypeError,
  );
  assert.throws(
    () => new LineNumberTokensFragment(
      new DefaultList<Token>([null as unknown as Token]),
    ),
    TypeError,
  );

  const mutatingTokens = new DefaultList<Token>();
  mutatingTokens.add(new LineNumberToken(7));
  mutatingTokens.add(
    new RecordingToken("clear", [], null, () => mutatingTokens.clear()),
  );
  assert.throws(
    () => new LineNumberTokensFragment(mutatingTokens),
    (error: unknown) =>
      error instanceof Error && error.name === "IndexOutOfBoundsException",
  );

  const fragment = new LineNumberTokensFragment(new LineNumberToken(3));
  const calls: Array<[string, LineNumberTokensFragment]> = [];
  const fragmentVisitor: FragmentVisitor = {
    visitFlexibleFragment() {},
    visitEndFlexibleBlockFragment() {},
    visitEndMovableBlockFragment() {},
    visitSpacerBetweenMovableBlocksFragment() {},
    visitStartFlexibleBlockFragment() {},
    visitStartMovableBlockFragment() {},
    visitFixedFragment(value) {
      calls.push(["FixedFragment", value as LineNumberTokensFragment]);
    },
  };

  fragment.accept(fragmentVisitor);
  fragment.accept(javaVisitor((value) => calls.push(["LineNumberTokensFragment", value])));

  assert.deepEqual(calls, [
    ["FixedFragment", fragment],
    ["LineNumberTokensFragment", fragment],
  ]);
  assert.throws(() => fragment.accept(null as unknown as FragmentVisitor), TypeError);
  assert.throws(() => fragment.accept(null as unknown as JavaFragmentVisitor), TypeError);
});
