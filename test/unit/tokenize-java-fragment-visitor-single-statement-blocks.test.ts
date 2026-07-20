import assert from "node:assert/strict";
import test from "node:test";

import { EndSingleStatementBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndSingleStatementBlockFragment.ts";
import { StartSingleStatementBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartSingleStatementBlockFragment.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { TokenizeJavaFragmentVisitor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/visitor/TokenizeJavaFragmentVisitor.ts";

const INTEGER_MAX_VALUE = 2_147_483_647;
const INTEGER_MIN_VALUE = -2_147_483_648;

function linkedFragments(
  startLineCount: number,
  endLineCount: number,
): readonly [StartSingleStatementBlockFragment, EndSingleStatementBlockFragment] {
  const start = new StartSingleStatementBlockFragment(
    0,
    startLineCount,
    2,
    18,
    "start single statement block",
  );
  const end = new EndSingleStatementBlockFragment(
    0,
    endLineCount,
    1,
    6,
    "end single statement block",
    start,
  );
  return [start, end];
}

function tokensFor(
  fragment: StartSingleStatementBlockFragment | EndSingleStatementBlockFragment,
): readonly Token[] {
  const visitor = new TokenizeJavaFragmentVisitor(0);
  fragment.accept(visitor);
  return visitor.getTokens().toArray();
}

function freshNewLine(count: number): NewLineToken {
  const token = new NewLineToken(count);
  assert.notStrictEqual(token, NewLineToken.NEWLINE_1);
  assert.notStrictEqual(token, NewLineToken.NEWLINE_2);
  return token;
}

class SequencedStartSingleStatementBlockFragment extends StartSingleStatementBlockFragment {
  public reads = 0;
  private readonly values: readonly number[];

  public constructor(values: readonly number[]) {
    super(0, 0, INTEGER_MAX_VALUE, 18, "sequenced start");
    this.values = values;
  }

  public override getLineCount(): number {
    return this.values[this.reads++]!;
  }
}

class SequencedEndSingleStatementBlockFragment extends EndSingleStatementBlockFragment {
  public reads = 0;
  private readonly values: readonly number[];

  public constructor(
    start: StartSingleStatementBlockFragment,
    values: readonly number[],
  ) {
    super(0, 0, INTEGER_MAX_VALUE, 6, "sequenced end", start);
    this.values = values;
  }

  public override getLineCount(): number {
    return this.values[this.reads++]!;
  }
}

class NullLinkedEndSingleStatementBlockFragment extends EndSingleStatementBlockFragment {
  public override getStartSingleStatementBlockFragment(): StartSingleStatementBlockFragment {
    return null as unknown as StartSingleStatementBlockFragment;
  }
}

test("single-statement starts preserve every spacing, block, and overflow branch", () => {
  assert.deepEqual(tokensFor(linkedFragments(0, 0)[0]), [
    StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK,
    TextToken.SPACE,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(1, 0)[0]), [
    StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(1, 1)[0]), [
    TextToken.SPACE,
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(2, 0)[0]), [
    NewLineToken.NEWLINE_1,
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(3, 0)[0]), [
    NewLineToken.NEWLINE_1,
    StartBlockToken.START_BLOCK,
    freshNewLine(2),
  ]);
  assert.deepEqual(tokensFor(linkedFragments(INTEGER_MIN_VALUE, 0)[0]), [
    NewLineToken.NEWLINE_1,
    StartBlockToken.START_BLOCK,
    freshNewLine(INTEGER_MAX_VALUE),
  ]);
});

test("single-statement ends preserve every linked-start and line-count branch", () => {
  assert.deepEqual(tokensFor(linkedFragments(0, 0)[1]), [
    TextToken.SPACE,
    EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(1, 0)[1]), [
    TextToken.SPACE,
    EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(2, 0)[1]), [
    TextToken.SPACE,
    EndBlockToken.END_BLOCK,
    TextToken.SPACE,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(0, 1)[1]), [
    EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(1, 1)[1]), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(0, 2)[1]), [
    EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
    NewLineToken.NEWLINE_2,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(1, 2)[1]), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    NewLineToken.NEWLINE_1,
  ]);
  assert.deepEqual(tokensFor(linkedFragments(0, 3)[1]), [
    EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
    freshNewLine(3),
  ]);
  assert.deepEqual(tokensFor(linkedFragments(1, 3)[1]), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    freshNewLine(2),
  ]);
  assert.deepEqual(tokensFor(linkedFragments(1, INTEGER_MIN_VALUE)[1]), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    freshNewLine(INTEGER_MAX_VALUE),
  ]);
});

test("source-derived if return and assignment sequences select sentinel or ordinary blocks", () => {
  const ifToken = new KeywordToken("if");
  const returnToken = new KeywordToken("return");

  const returnVisitor = new TokenizeJavaFragmentVisitor(0);
  new TokensFragment(ifToken, TextToken.SPACE, new TextToken("(args == null)"))
    .accept(returnVisitor);
  const [returnStart, returnEnd] = linkedFragments(1, 0);
  returnStart.accept(returnVisitor);
  new TokensFragment(returnToken, TextToken.SEMICOLON).accept(returnVisitor);
  returnEnd.accept(returnVisitor);
  assert.deepEqual(returnVisitor.getTokens().toArray(), [
    ifToken,
    TextToken.SPACE,
    returnVisitor.getTokens().get(2),
    StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK,
    NewLineToken.NEWLINE_1,
    returnToken,
    TextToken.SEMICOLON,
    TextToken.SPACE,
    EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
  ]);
  assert.equal(
    (returnVisitor.getTokens().get(2) as TextToken).getText(),
    "(args == null)",
  );

  const assignmentVisitor = new TokenizeJavaFragmentVisitor(0);
  const [assignmentStart, assignmentEnd] = linkedFragments(2, 1);
  assignmentStart.accept(assignmentVisitor);
  const assignment = new TextToken("i = 0;");
  new TokensFragment(assignment).accept(assignmentVisitor);
  assignmentEnd.accept(assignmentVisitor);
  assert.deepEqual(assignmentVisitor.getTokens().toArray(), [
    NewLineToken.NEWLINE_1,
    StartBlockToken.START_BLOCK,
    NewLineToken.NEWLINE_1,
    assignment,
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
  ]);
});

test("single-statement visits preserve repeated getter timing", () => {
  const sequencedStart = new SequencedStartSingleStatementBlockFragment([3, 4]);
  new EndSingleStatementBlockFragment(
    0,
    0,
    INTEGER_MAX_VALUE,
    6,
    "linked end",
    sequencedStart,
  );
  assert.deepEqual(tokensFor(sequencedStart), [
    NewLineToken.NEWLINE_1,
    StartBlockToken.START_BLOCK,
    freshNewLine(3),
  ]);
  assert.equal(sequencedStart.reads, 2);

  const linkedStart = linkedFragments(1, 0)[0];
  const sequencedEnd = new SequencedEndSingleStatementBlockFragment(
    linkedStart,
    [3, 4],
  );
  assert.deepEqual(tokensFor(sequencedEnd), [
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_BLOCK,
    freshNewLine(3),
  ]);
  assert.equal(sequencedEnd.reads, 2);
});

test("single-statement null failures occur before output unless the branch does not read the link", () => {
  const nullStartVisitor = new TokenizeJavaFragmentVisitor(0);
  assert.throws(
    () =>
      nullStartVisitor.visitStartSingleStatementBlockFragment(
        null as unknown as StartSingleStatementBlockFragment,
      ),
    { name: "NullPointerException" },
  );
  assert.equal(nullStartVisitor.getTokens().size(), 0);

  const unlinkedZero = new StartSingleStatementBlockFragment(
    0,
    0,
    2,
    18,
    "unlinked zero",
  );
  assert.deepEqual(tokensFor(unlinkedZero), [
    StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK,
    TextToken.SPACE,
  ]);

  const unlinkedOne = new StartSingleStatementBlockFragment(
    0,
    1,
    2,
    18,
    "unlinked one",
  );
  const unlinkedVisitor = new TokenizeJavaFragmentVisitor(0);
  assert.throws(() => unlinkedOne.accept(unlinkedVisitor), {
    name: "NullPointerException",
  });
  assert.equal(unlinkedVisitor.getTokens().size(), 0);

  const dummyStart = linkedFragments(0, 0)[0];
  const nullLinkedEnd = new NullLinkedEndSingleStatementBlockFragment(
    0,
    0,
    1,
    6,
    "null linked end",
    dummyStart,
  );
  const nullLinkedVisitor = new TokenizeJavaFragmentVisitor(0);
  assert.throws(() => nullLinkedEnd.accept(nullLinkedVisitor), {
    name: "NullPointerException",
  });
  assert.equal(nullLinkedVisitor.getTokens().size(), 0);
});
