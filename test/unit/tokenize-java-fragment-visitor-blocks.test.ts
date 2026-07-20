import assert from "node:assert/strict";
import test from "node:test";

import { EndBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBlockFragment.ts";
import { EndBlockInParameterFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBlockInParameterFragment.ts";
import { EndBodyFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBodyFragment.ts";
import { EndBodyInParameterFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBodyInParameterFragment.ts";
import { StartBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartBlockFragment.ts";
import { StartBodyFragment } from "../../src/org/jd/core/v1/model/javafragment/StartBodyFragment.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { TokenizeJavaFragmentVisitor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/visitor/TokenizeJavaFragmentVisitor.ts";

function tokensFor(
  fragment:
    | StartBlockFragment
    | EndBlockFragment
    | EndBlockInParameterFragment
    | StartBodyFragment
    | EndBodyFragment
    | EndBodyInParameterFragment,
): readonly Token[] {
  const visitor = new TokenizeJavaFragmentVisitor(0);
  fragment.accept(visitor);
  return visitor.getTokens().toArray();
}

function startBlock(lineCount: number): StartBlockFragment {
  return new StartBlockFragment(0, lineCount, 2_147_483_647, 20, "start block");
}

function endBlock(lineCount: number): EndBlockFragment {
  const start = startBlock(0);
  return new EndBlockFragment(0, lineCount, 2_147_483_647, 20, "end block", start);
}

function endBlockInParameter(lineCount: number): EndBlockInParameterFragment {
  const start = startBlock(0);
  return new EndBlockInParameterFragment(
    0,
    lineCount,
    2_147_483_647,
    20,
    "end block in parameter",
    start,
  );
}

function startBody(lineCount: number): StartBodyFragment {
  return new StartBodyFragment(0, lineCount, 2_147_483_647, 9, "start body");
}

function endBody(lineCount: number, startLineCount: number): EndBodyFragment {
  const start = startBody(startLineCount);
  return new EndBodyFragment(0, lineCount, 2_147_483_647, 8, "end body", start);
}

function endBodyInParameter(
  lineCount: number,
  startLineCount = 1,
): EndBodyInParameterFragment {
  const start = startBody(startLineCount);
  return new EndBodyInParameterFragment(
    0,
    lineCount,
    2_147_483_647,
    10,
    "end body in parameter",
    start,
  );
}

function freshNewLine(count: number): NewLineToken {
  const token = new NewLineToken(count);
  assert.notStrictEqual(token, NewLineToken.NEWLINE_1);
  assert.notStrictEqual(token, NewLineToken.NEWLINE_2);
  return token;
}

test("ordinary block start and end visits preserve every line-count branch", () => {
  assert.deepEqual(tokensFor(startBlock(0)), [
    StartBlockToken.START_BLOCK,
    TextToken.SPACE,
  ]);
  assert.deepEqual(tokensFor(startBlock(1)), [
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(startBlock(2)), [
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_2,
  ]);
  assert.deepEqual(tokensFor(startBlock(3)), [
    StartBlockToken.START_BLOCK,
    freshNewLine(3),
  ]);

  assert.deepEqual(tokensFor(endBlock(0)), [
    TextToken.SPACE,
    EndBlockToken.END_BLOCK,
  ]);
  assert.deepEqual(tokensFor(endBlock(1)), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
  ]);
  assert.deepEqual(tokensFor(endBlock(2)), [
    NewLineToken.NEWLINE_2,
    EndBlockToken.END_BLOCK,
  ]);
  assert.deepEqual(tokensFor(endBlock(3)), [
    freshNewLine(3),
    EndBlockToken.END_BLOCK,
  ]);
});

test("parameter block ends append the exact comma placement", () => {
  assert.deepEqual(tokensFor(endBlockInParameter(0)), [
    TextToken.SPACE,
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
  ]);
  assert.deepEqual(tokensFor(endBlockInParameter(1)), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
  ]);
  assert.deepEqual(tokensFor(endBlockInParameter(2)), [
    NewLineToken.NEWLINE_2,
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
  ]);
  assert.deepEqual(tokensFor(endBlockInParameter(3)), [
    freshNewLine(3),
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
  ]);
});

test("body starts preserve every spacing and signed-subtraction branch", () => {
  assert.deepEqual(tokensFor(startBody(0)), [
    TextToken.SPACE,
    StartBlockToken.START_BLOCK,
    TextToken.SPACE,
  ]);
  assert.deepEqual(tokensFor(startBody(1)), [
    TextToken.SPACE,
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(startBody(2)), [
    NewLineToken.NEWLINE_1,
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(startBody(3)), [
    NewLineToken.NEWLINE_1,
    StartBlockToken.START_BLOCK,
    freshNewLine(2),
  ]);
  assert.equal(
    (tokensFor(startBody(-2_147_483_648))[2] as NewLineToken).getCount(),
    2_147_483_647,
  );
});

test("body ends preserve linked-start reads and every line-count branch", () => {
  assert.deepEqual(tokensFor(endBody(0, 1)), [
    TextToken.SPACE,
    EndBlockToken.END_BLOCK,
  ]);
  assert.deepEqual(tokensFor(endBody(1, 0)), [
    TextToken.SPACE,
    EndBlockToken.END_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(endBody(1, 1)), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
  ]);
  assert.deepEqual(tokensFor(endBody(2, 1)), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(endBody(3, 1)), [
    freshNewLine(2),
    EndBlockToken.END_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.equal(
    (tokensFor(endBody(-2_147_483_648, 1))[0] as NewLineToken).getCount(),
    2_147_483_647,
  );
});

test("parameter body ends preserve comma, space, and newline placement", () => {
  assert.deepEqual(tokensFor(endBodyInParameter(0)), [
    TextToken.SPACE,
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
  ]);
  assert.deepEqual(tokensFor(endBodyInParameter(1)), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
    TextToken.SPACE,
  ]);
  assert.deepEqual(tokensFor(endBodyInParameter(2)), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(endBodyInParameter(3)), [
    freshNewLine(2),
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
    NewLineToken.NEWLINE_1,
  ]);
  assert.equal(
    (tokensFor(endBodyInParameter(-2_147_483_648))[0] as NewLineToken).getCount(),
    2_147_483_647,
  );
});

test("class, method, array, lambda, and subtype-in-parameter sequences use ordinary block identities", () => {
  const visitor = new TokenizeJavaFragmentVisitor(0);

  const classStart = startBody(1);
  const classEnd = new EndBodyFragment(0, 1, 1, 3, "class end", classStart);
  classStart.accept(visitor);
  classEnd.accept(visitor);

  const methodStart = startBody(0);
  const methodEnd = new EndBodyFragment(0, 1, 1, 8, "method end", methodStart);
  methodStart.accept(visitor);
  methodEnd.accept(visitor);

  const arrayStart = startBlock(0);
  const arrayEnd = new EndBlockFragment(0, 0, 2_147_483_647, 20, "array end", arrayStart);
  arrayStart.accept(visitor);
  arrayEnd.accept(visitor);

  const lambdaStart = startBlock(1);
  const lambdaEnd = new EndBlockInParameterFragment(
    0,
    1,
    2,
    15,
    "lambda end in parameter",
    lambdaStart,
  );
  lambdaStart.accept(visitor);
  lambdaEnd.accept(visitor);

  const subtypeStart = startBody(1);
  const subtypeEnd = new EndBodyInParameterFragment(
    0,
    1,
    1,
    10,
    "subtype end in parameter",
    subtypeStart,
  );
  subtypeStart.accept(visitor);
  subtypeEnd.accept(visitor);

  assert.deepEqual(visitor.getTokens().toArray(), [
    TextToken.SPACE,
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_1,
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    TextToken.SPACE,
    StartBlockToken.START_BLOCK,
    TextToken.SPACE,
    TextToken.SPACE,
    EndBlockToken.END_BLOCK,
    NewLineToken.NEWLINE_1,
    StartBlockToken.START_BLOCK,
    TextToken.SPACE,
    TextToken.SPACE,
    EndBlockToken.END_BLOCK,
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_1,
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
    TextToken.SPACE,
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_1,
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    TextToken.COMMA,
    TextToken.SPACE,
  ]);
});

test("null ordinary block and body arguments fail before output mutation", () => {
  const cases: readonly ((visitor: TokenizeJavaFragmentVisitor) => void)[] = [
    (visitor) =>
      visitor.visitStartBlockFragment(null as unknown as StartBlockFragment),
    (visitor) =>
      visitor.visitEndBlockFragment(null as unknown as EndBlockFragment),
    (visitor) =>
      visitor.visitEndBlockInParameterFragment(
        null as unknown as EndBlockInParameterFragment,
      ),
    (visitor) =>
      visitor.visitStartBodyFragment(null as unknown as StartBodyFragment),
    (visitor) =>
      visitor.visitEndBodyFragment(null as unknown as EndBodyFragment),
    (visitor) =>
      visitor.visitEndBodyInParameterFragment(
        null as unknown as EndBodyInParameterFragment,
      ),
  ];

  for (const invoke of cases) {
    const visitor = new TokenizeJavaFragmentVisitor(0);
    assert.throws(
      () => invoke(visitor),
      (error: unknown) =>
        error instanceof Error && error.name === "NullPointerException",
    );
    assert.equal(visitor.getTokens().size(), 0);
  }
});
