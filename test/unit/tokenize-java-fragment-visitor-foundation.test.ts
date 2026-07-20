import assert from "node:assert/strict";
import test from "node:test";

import { LineNumberTokensFragment } from "../../src/org/jd/core/v1/model/javafragment/LineNumberTokensFragment.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { BooleanConstantToken } from "../../src/org/jd/core/v1/model/token/BooleanConstantToken.ts";
import { CharacterConstantToken } from "../../src/org/jd/core/v1/model/token/CharacterConstantToken.ts";
import { DeclarationToken } from "../../src/org/jd/core/v1/model/token/DeclarationToken.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../src/org/jd/core/v1/model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { NumericConstantToken } from "../../src/org/jd/core/v1/model/token/NumericConstantToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../src/org/jd/core/v1/model/token/StartMarkerToken.ts";
import { StringConstantToken } from "../../src/org/jd/core/v1/model/token/StringConstantToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { TokenizeJavaFragmentVisitor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/visitor/TokenizeJavaFragmentVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class ExplicitTokensFragment extends TokensFragment {
  public constructor(tokens: DefaultList<Token>) {
    super(0, tokens);
  }
}

class VisitorProbe extends TokenizeJavaFragmentVisitor {
  public replaceTokens(tokens: DefaultList<Token>): void {
    this.tokens = tokens;
  }
}

class MutatingToken implements Token {
  private readonly tokens: DefaultList<Token>;

  public constructor(tokens: DefaultList<Token>) {
    this.tokens = tokens;
  }

  public accept(_visitor: TokenVisitor): void {
    this.tokens.clear();
  }
}

function copiedTokens(): readonly Token[] {
  return [
    new BooleanConstantToken(true),
    new CharacterConstantToken("x", "Owner"),
    new DeclarationToken(DeclarationToken.TYPE, "a/B", "B", null),
    EndBlockToken.END_BLOCK,
    EndMarkerToken.COMMENT,
    new KeywordToken("if"),
    new NumericConstantToken("17"),
    new ReferenceToken(ReferenceToken.TYPE, "a/B", "B", null, "Owner"),
    StartBlockToken.START_BLOCK,
    StartMarkerToken.COMMENT,
    new StringConstantToken("value", "Owner"),
    new TextToken("text"),
  ];
}

test("constructor retains one output list and preserves Java int capacity handling", () => {
  const visitor = new TokenizeJavaFragmentVisitor(4);
  const tokens = visitor.getTokens();

  tokens.add(TextToken.SPACE);

  assert.equal(visitor.getTokens(), tokens);
  assert.deepEqual(visitor.getTokens().toArray(), [TextToken.SPACE]);
  assert.doesNotThrow(() => new TokenizeJavaFragmentVisitor(0x1_0000_0001));
  assert.throws(
    () => new TokenizeJavaFragmentVisitor(-1),
    (error: unknown) => error instanceof Error && error.name === "IllegalArgumentException",
  );
});

test("nested token visitors append through the live protected output field", () => {
  const visitor = new VisitorProbe(0);
  const original = visitor.getTokens();
  const replacement = new DefaultList<Token>();

  visitor.replaceTokens(replacement);
  new TokensFragment(TextToken.COMMA).accept(visitor);

  assert.equal(visitor.getTokens(), replacement);
  assert.equal(original.size(), 0);
  assert.deepEqual(replacement.toArray(), [TextToken.COMMA]);
});

test("known-line traversal inserts signed Java int deltas and preserves token identity", () => {
  const line10 = new LineNumberToken(10);
  const line10Again = new LineNumberToken(10);
  const line11 = new LineNumberToken(11);
  const line13 = new LineNumberToken(13);
  const max = new LineNumberToken(2_147_483_647);
  const min = new LineNumberToken(-2_147_483_648);
  const copied = copiedTokens();
  const fragment = new LineNumberTokensFragment(
    line10,
    NewLineToken.NEWLINE_2,
    LineNumberToken.UNKNOWN_LINE_NUMBER,
    line10Again,
    line11,
    line13,
    max,
    min,
    ...copied,
  );
  const visitor = new TokenizeJavaFragmentVisitor(1);

  visitor.visitLineNumberTokensFragment(fragment);

  const output = visitor.getTokens().toArray();
  assert.equal(output[0], line10);
  assert.equal(output[1], line10Again);
  assert.equal(output[2], NewLineToken.NEWLINE_1);
  assert.equal(output[3], line11);
  assert.equal(output[4], NewLineToken.NEWLINE_2);
  assert.equal(output[5], line13);
  assert.ok(output[6] instanceof NewLineToken);
  assert.notEqual(output[6], NewLineToken.NEWLINE_1);
  assert.notEqual(output[6], NewLineToken.NEWLINE_2);
  assert.equal((output[6] as NewLineToken).getCount(), 2_147_483_634);
  assert.equal(output[7], max);
  assert.equal(output[8], NewLineToken.NEWLINE_1);
  assert.equal(output[9], min);
  assert.deepEqual(output.slice(10), copied);
  assert.equal(output.includes(LineNumberToken.UNKNOWN_LINE_NUMBER), false);
  assert.equal(output.includes(NewLineToken.NEWLINE_2, 1), true);
});

test("unknown-line traversal suppresses every line token and copies other tokens in caller order", () => {
  const copied = copiedTokens();
  const source = new DefaultList<Token>([
    copied[0] as Token,
    LineNumberToken.UNKNOWN_LINE_NUMBER,
    copied[1] as Token,
    new LineNumberToken(27),
    NewLineToken.NEWLINE_2,
    ...copied.slice(2),
  ]);
  const visitor = new TokenizeJavaFragmentVisitor(0);

  visitor.visitTokensFragment(new ExplicitTokensFragment(source));

  assert.deepEqual(visitor.getTokens().toArray(), [
    copied[0],
    copied[1],
    NewLineToken.NEWLINE_2,
    ...copied.slice(2),
  ]);
});

test("focused JavaFragmentToTokenTest token fragments keep known and unknown line behavior distinct", () => {
  const ifToken = new KeywordToken("if");
  const nullToken = new KeywordToken("null");
  const knownLine = new LineNumberToken(7);
  const known = new LineNumberTokensFragment(
    ifToken,
    TextToken.SPACE,
    TextToken.LEFTROUNDBRACKET,
    knownLine,
    new TextToken("args == "),
    nullToken,
    TextToken.RIGHTROUNDBRACKET,
  );
  const unknownLine = LineNumberToken.UNKNOWN_LINE_NUMBER;
  const unknown = new TokensFragment(
    ifToken,
    TextToken.SPACE,
    TextToken.LEFTROUNDBRACKET,
    unknownLine,
    new TextToken("args == "),
    nullToken,
    TextToken.RIGHTROUNDBRACKET,
  );
  const visitor = new TokenizeJavaFragmentVisitor(14);

  known.accept(visitor);
  unknown.accept(visitor);

  const output = visitor.getTokens().toArray();
  assert.equal(output.filter((token) => token === knownLine).length, 1);
  assert.equal(output.includes(unknownLine), false);
  assert.deepEqual(output.slice(0, 7), known.getTokens().toArray());
  assert.deepEqual(output.slice(7), [
    ifToken,
    TextToken.SPACE,
    TextToken.LEFTROUNDBRACKET,
    unknown.getTokens().get(4),
    nullToken,
    TextToken.RIGHTROUNDBRACKET,
  ]);
});

test("token traversal preserves partial mutation and fail-fast iteration timing", () => {
  const nullTokens = new DefaultList<Token>([
    TextToken.COMMA,
    null as unknown as Token,
  ]);
  const nullVisitor = new TokenizeJavaFragmentVisitor(0);

  assert.throws(
    () => {
      nullVisitor.visitTokensFragment(new ExplicitTokensFragment(nullTokens));
    },
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
  assert.deepEqual(nullVisitor.getTokens().toArray(), [TextToken.COMMA]);

  const mutatingTokens = new DefaultList<Token>();
  mutatingTokens.add(TextToken.COMMA);
  mutatingTokens.add(new MutatingToken(mutatingTokens));
  mutatingTokens.add(TextToken.SEMICOLON);
  const mutatingVisitor = new TokenizeJavaFragmentVisitor(0);

  assert.throws(
    () => mutatingVisitor.visitTokensFragment(
      new ExplicitTokensFragment(mutatingTokens),
    ),
    (error: unknown) => error instanceof Error && error.name === "ConcurrentModificationException",
  );
  assert.deepEqual(mutatingVisitor.getTokens().toArray(), [TextToken.COMMA]);
});
