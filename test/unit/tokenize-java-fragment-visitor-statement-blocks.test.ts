import assert from "node:assert/strict";
import test from "node:test";

import { EndStatementsBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndStatementsBlockFragment.ts";
import {
  StartStatementsBlockFragment,
  type StartStatementsBlockFragmentGroup,
} from "../../src/org/jd/core/v1/model/javafragment/StartStatementsBlockFragment.ts";
import { StartStatementsDoWhileBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsDoWhileBlockFragment.ts";
import { StartStatementsInfiniteForBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsInfiniteForBlockFragment.ts";
import { StartStatementsInfiniteWhileBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsInfiniteWhileBlockFragment.ts";
import { StartStatementsTryBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsTryBlockFragment.ts";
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

type StartFragment =
  | StartStatementsBlockFragment
  | StartStatementsDoWhileBlockFragment
  | StartStatementsInfiniteForBlockFragment
  | StartStatementsInfiniteWhileBlockFragment
  | StartStatementsTryBlockFragment;

type SpecialKind = "do" | "for" | "while" | "try";

function groupWithLineCount(lineCount: number): StartStatementsBlockFragmentGroup {
  return new StartStatementsBlockFragment(
    INTEGER_MIN_VALUE,
    lineCount,
    INTEGER_MAX_VALUE,
    0,
    "group root",
  ).getGroup();
}

function ordinaryStart(
  lineCount: number,
  groupMinimum: number,
): StartStatementsBlockFragment {
  return new StartStatementsBlockFragment(
    INTEGER_MIN_VALUE,
    lineCount,
    INTEGER_MAX_VALUE,
    18,
    "start statements block",
    groupWithLineCount(groupMinimum),
  );
}

function end(
  lineCount: number,
  groupMinimum: number,
): EndStatementsBlockFragment {
  return new EndStatementsBlockFragment(
    INTEGER_MIN_VALUE,
    lineCount,
    INTEGER_MAX_VALUE,
    6,
    "end statements block",
    groupWithLineCount(groupMinimum),
  );
}

function special(
  kind: SpecialKind,
  lineCount: number,
  groupMinimum: number,
): StartFragment {
  const args = [
    INTEGER_MIN_VALUE,
    lineCount,
    INTEGER_MAX_VALUE,
    14,
    `start ${kind}`,
    groupWithLineCount(groupMinimum),
  ] as const;

  switch (kind) {
    case "do":
      return new StartStatementsDoWhileBlockFragment(...args);
    case "for":
      return new StartStatementsInfiniteForBlockFragment(...args);
    case "while":
      return new StartStatementsInfiniteWhileBlockFragment(...args);
    case "try":
      return new StartStatementsTryBlockFragment(...args);
  }
}

function tokensFor(fragment: StartFragment | EndStatementsBlockFragment): readonly Token[] {
  const visitor = new TokenizeJavaFragmentVisitor(0);
  fragment.accept(visitor);
  return visitor.getTokens().toArray();
}

function tokenNames(values: readonly Token[]): readonly string[] {
  return values.map((token) => {
    if (token === TextToken.SPACE) return "SPACE";
    if (token === TextToken.LEFTROUNDBRACKET) return "LEFTROUNDBRACKET";
    if (token === TextToken.RIGHTROUNDBRACKET) return "RIGHTROUNDBRACKET";
    if (token === TextToken.INFINITE_FOR) return "INFINITE_FOR";
    if (token === NewLineToken.NEWLINE_1) return "NEWLINE_1";
    if (token === NewLineToken.NEWLINE_2) return "NEWLINE_2";
    if (token === StartBlockToken.START_BLOCK) return "START_BLOCK";
    if (token === EndBlockToken.END_BLOCK) return "END_BLOCK";
    if (token instanceof NewLineToken) return `NEWLINE:${token.getCount()}`;
    if (token instanceof KeywordToken) return `KEYWORD:${String(token.getKeyword())}`;
    if (token instanceof TextToken) return `TEXT:${String(token.getText())}`;
    return token.constructor.name;
  });
}

function assertNames(
  fragment: StartFragment | EndStatementsBlockFragment,
  expected: readonly string[],
): void {
  assert.deepEqual(tokenNames(tokensFor(fragment)), expected);
}

test("ordinary grouped starts preserve every line-count and group-minimum branch", () => {
  const cases: ReadonlyArray<readonly [number, number, readonly string[]]> = [
    [0, 2, ["SPACE", "START_BLOCK", "SPACE"]],
    [1, 0, ["NEWLINE_1", "START_BLOCK", "SPACE"]],
    [1, 1, ["SPACE", "START_BLOCK", "NEWLINE_1"]],
    [2, 0, ["NEWLINE_2", "START_BLOCK", "SPACE"]],
    [2, 1, ["SPACE", "START_BLOCK", "NEWLINE_2"]],
    [2, 2, ["NEWLINE_1", "START_BLOCK", "NEWLINE_1"]],
    [3, 0, ["NEWLINE:3", "START_BLOCK", "SPACE"]],
    [3, 1, ["SPACE", "START_BLOCK", "NEWLINE:3"]],
    [3, 2, ["NEWLINE_1", "START_BLOCK", "NEWLINE:2"]],
    [INTEGER_MIN_VALUE, INTEGER_MAX_VALUE, ["NEWLINE_1", "START_BLOCK", `NEWLINE:${INTEGER_MAX_VALUE}`]],
  ];

  for (const [lineCount, groupMinimum, expected] of cases) {
    assertNames(ordinaryStart(lineCount, groupMinimum), expected);
  }
});

test("grouped ends preserve every line-count and group-minimum branch", () => {
  const cases: ReadonlyArray<readonly [number, number, readonly string[]]> = [
    [0, 2, ["SPACE", "END_BLOCK", "SPACE"]],
    [1, 0, ["SPACE", "END_BLOCK", "NEWLINE_1"]],
    [1, 1, ["NEWLINE_1", "END_BLOCK", "SPACE"]],
    [2, 0, ["SPACE", "END_BLOCK", "NEWLINE_2"]],
    [2, 1, ["NEWLINE_1", "END_BLOCK", "NEWLINE_1"]],
    [2, 2, ["NEWLINE:1", "END_BLOCK", "NEWLINE_1"]],
    [3, 0, ["SPACE", "END_BLOCK", "NEWLINE:3"]],
    [3, 1, ["NEWLINE:3", "END_BLOCK"]],
    [3, 2, ["NEWLINE:2", "END_BLOCK", "NEWLINE_1"]],
    [INTEGER_MIN_VALUE, INTEGER_MAX_VALUE, [`NEWLINE:${INTEGER_MAX_VALUE}`, "END_BLOCK", "NEWLINE_1"]],
  ];

  for (const [lineCount, groupMinimum, expected] of cases) {
    assertNames(end(lineCount, groupMinimum), expected);
  }
});

test("special try starts preserve every shared-helper branch", () => {
  const cases: ReadonlyArray<readonly [number, number, readonly string[]]> = [
    [0, 2, ["KEYWORD:try", "SPACE", "START_BLOCK", "SPACE"]],
    [1, 0, ["NEWLINE_1", "KEYWORD:try", "SPACE", "START_BLOCK", "SPACE"]],
    [1, 1, ["KEYWORD:try", "SPACE", "START_BLOCK", "NEWLINE_1"]],
    [2, 0, ["NEWLINE_2", "KEYWORD:try", "SPACE", "START_BLOCK", "SPACE"]],
    [2, 1, ["NEWLINE_1", "KEYWORD:try", "SPACE", "START_BLOCK", "NEWLINE_1"]],
    [2, 2, ["KEYWORD:try", "NEWLINE_1", "START_BLOCK", "NEWLINE_1"]],
    [3, 0, ["NEWLINE:3", "KEYWORD:try", "SPACE", "START_BLOCK", "SPACE"]],
    [3, 1, ["KEYWORD:try", "SPACE", "START_BLOCK", "NEWLINE:3"]],
    [3, 2, ["KEYWORD:try", "NEWLINE_1", "START_BLOCK", "NEWLINE:2"]],
    [INTEGER_MIN_VALUE, INTEGER_MAX_VALUE, ["KEYWORD:try", "NEWLINE_1", "START_BLOCK", `NEWLINE:${INTEGER_MAX_VALUE}`]],
  ];

  for (const [lineCount, groupMinimum, expected] of cases) {
    assertNames(special("try", lineCount, groupMinimum), expected);
  }
});

test("do and empty for/while starters preserve source token order and singleton identity", () => {
  const doFirst = tokensFor(special("do", 1, 1));
  const doSecond = tokensFor(special("do", 1, 1));
  assert.deepEqual(tokenNames(doFirst), [
    "KEYWORD:do",
    "SPACE",
    "START_BLOCK",
    "NEWLINE_1",
  ]);
  assert.strictEqual(doFirst[0], doSecond[0]);

  const forFirst = tokensFor(special("for", 1, 1));
  const forSecond = tokensFor(special("for", 1, 1));
  assert.deepEqual(tokenNames(forFirst), [
    "KEYWORD:for",
    "INFINITE_FOR",
    "SPACE",
    "START_BLOCK",
    "NEWLINE_1",
  ]);
  assert.strictEqual(forFirst[0], forSecond[0]);
  assert.strictEqual(forFirst[1], TextToken.INFINITE_FOR);

  const whileFirst = tokensFor(special("while", 1, 1));
  const whileSecond = tokensFor(special("while", 1, 1));
  assert.deepEqual(tokenNames(whileFirst), [
    "KEYWORD:while",
    "SPACE",
    "LEFTROUNDBRACKET",
    "KEYWORD:true",
    "RIGHTROUNDBRACKET",
    "SPACE",
    "START_BLOCK",
    "NEWLINE_1",
  ]);
  assert.strictEqual(whileFirst[0], whileSecond[0]);
  assert.strictEqual(whileFirst[1], TextToken.SPACE);
  assert.strictEqual(whileFirst[2], TextToken.LEFTROUNDBRACKET);
  assert.strictEqual(whileFirst[3], whileSecond[3]);
  assert.strictEqual(whileFirst[4], TextToken.RIGHTROUNDBRACKET);
});

class RecordingSpecialHelperVisitor extends TokenizeJavaFragmentVisitor {
  public readonly calls: Array<readonly [StartStatementsBlockFragment, readonly Token[]]> = [];

  protected override visitStartStatementsBlockWithTokens(
    fragment: StartStatementsBlockFragment,
    adds: readonly Token[],
  ): void {
    this.calls.push([fragment, adds]);
  }
}

test("all four special public visits delegate through the protected helper", () => {
  const visitor = new RecordingSpecialHelperVisitor(0);
  const fragments = [
    special("do", 1, 1),
    special("for", 1, 1),
    special("while", 1, 1),
    special("try", 1, 1),
  ] as const;

  for (const fragment of fragments) fragment.accept(visitor);

  assert.deepEqual(visitor.calls.map(([fragment]) => fragment), fragments);
  assert.deepEqual(visitor.calls.map(([, adds]) => tokenNames(adds)), [
    ["KEYWORD:do"],
    ["KEYWORD:for", "INFINITE_FOR"],
    ["KEYWORD:while", "SPACE", "LEFTROUNDBRACKET", "KEYWORD:true", "RIGHTROUNDBRACKET"],
    ["KEYWORD:try"],
  ]);
  assert.equal(visitor.getTokens().size(), 0);
});

test("linked try/catch/finally blocks preserve the upstream group and token sequence", () => {
  const tryStart = new StartStatementsTryBlockFragment(0, 1, 2, 14, "try");
  const group = tryStart.getGroup();
  const tryEnd = new EndStatementsBlockFragment(0, 1, 2, 6, "try end", group);
  const catchStart = new StartStatementsBlockFragment(0, 1, 2, 14, "catch", group);
  const catchEnd = new EndStatementsBlockFragment(0, 1, 2, 6, "catch end", group);
  const finallyStart = new StartStatementsBlockFragment(0, 1, 2, 14, "finally", group);
  const finallyEnd = new EndStatementsBlockFragment(0, 1, 2, 6, "finally end", group);
  const catchToken = new KeywordToken("catch");
  const finallyToken = new KeywordToken("finally");
  const visitor = new TokenizeJavaFragmentVisitor(0);

  tryStart.accept(visitor);
  tryEnd.accept(visitor);
  new TokensFragment(catchToken).accept(visitor);
  catchStart.accept(visitor);
  catchEnd.accept(visitor);
  new TokensFragment(finallyToken).accept(visitor);
  finallyStart.accept(visitor);
  finallyEnd.accept(visitor);

  assert.deepEqual(tokenNames(visitor.getTokens().toArray()), [
    "KEYWORD:try", "SPACE", "START_BLOCK", "NEWLINE_1",
    "NEWLINE_1", "END_BLOCK", "SPACE",
    "KEYWORD:catch", "SPACE", "START_BLOCK", "NEWLINE_1",
    "NEWLINE_1", "END_BLOCK", "SPACE",
    "KEYWORD:finally", "SPACE", "START_BLOCK", "NEWLINE_1",
    "NEWLINE_1", "END_BLOCK", "SPACE",
  ]);
});

class SequencedStart extends StartStatementsBlockFragment {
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

class SequencedTryStart extends StartStatementsTryBlockFragment {
  public reads = 0;
  private readonly values: readonly number[];

  public constructor(values: readonly number[]) {
    super(0, 0, INTEGER_MAX_VALUE, 14, "sequenced try");
    this.values = values;
  }

  public override getLineCount(): number {
    return this.values[this.reads++]!;
  }
}

class SequencedEnd extends EndStatementsBlockFragment {
  public reads = 0;
  private readonly values: readonly number[];

  public constructor(group: StartStatementsBlockFragmentGroup, values: readonly number[]) {
    super(0, 0, INTEGER_MAX_VALUE, 6, "sequenced end", group);
    this.values = values;
  }

  public override getLineCount(): number {
    return this.values[this.reads++]!;
  }
}

test("group minimum is read before the switch and default branches repeat line-count reads", () => {
  const start = new SequencedStart([2, 2, 3, 4]);
  assert.deepEqual(tokenNames(tokensFor(start)), [
    "NEWLINE_1",
    "START_BLOCK",
    "NEWLINE:3",
  ]);
  assert.equal(start.reads, 4);

  const specialStart = new SequencedTryStart([2, 2, 3, 4]);
  assert.deepEqual(tokenNames(tokensFor(specialStart)), [
    "KEYWORD:try",
    "NEWLINE_1",
    "START_BLOCK",
    "NEWLINE:3",
  ]);
  assert.equal(specialStart.reads, 4);

  const root = new StartStatementsBlockFragment(0, 5, 10, 0, "root");
  const sequencedEnd = new SequencedEnd(root.getGroup(), [2, 2, 3, 4]);
  assert.deepEqual(tokenNames(tokensFor(sequencedEnd)), [
    "NEWLINE:3",
    "END_BLOCK",
    "NEWLINE_1",
  ]);
  assert.equal(sequencedEnd.reads, 4);
});

class NullGroupStart extends StartStatementsBlockFragment {
  public lineReads = 0;

  public override getGroup(): StartStatementsBlockFragmentGroup {
    return null as unknown as StartStatementsBlockFragmentGroup;
  }

  public override getLineCount(): number {
    this.lineReads++;
    return super.getLineCount();
  }
}

class NullGroupTryStart extends StartStatementsTryBlockFragment {
  public lineReads = 0;

  public override getGroup(): StartStatementsBlockFragmentGroup {
    return null as unknown as StartStatementsBlockFragmentGroup;
  }

  public override getLineCount(): number {
    this.lineReads++;
    return super.getLineCount();
  }
}

class NullGroupEnd extends EndStatementsBlockFragment {
  public lineReads = 0;

  public override getGroup(): StartStatementsBlockFragmentGroup {
    return null as unknown as StartStatementsBlockFragmentGroup;
  }

  public override getLineCount(): number {
    this.lineReads++;
    return super.getLineCount();
  }
}

test("null fragments and null groups fail before line-count reads or output mutation", () => {
  const directCases: ReadonlyArray<readonly [
    (visitor: TokenizeJavaFragmentVisitor) => void,
    TokenizeJavaFragmentVisitor,
  ]> = [
    [
      (visitor) => visitor.visitStartStatementsBlockFragment(null as unknown as StartStatementsBlockFragment),
      new TokenizeJavaFragmentVisitor(0),
    ],
    [
      (visitor) => visitor.visitEndStatementsBlockFragment(null as unknown as EndStatementsBlockFragment),
      new TokenizeJavaFragmentVisitor(0),
    ],
    [
      (visitor) => visitor.visitStartStatementsTryBlockFragment(null as unknown as StartStatementsTryBlockFragment),
      new TokenizeJavaFragmentVisitor(0),
    ],
  ];

  for (const [invoke, visitor] of directCases) {
    assert.throws(() => invoke(visitor), { name: "NullPointerException" });
    assert.equal(visitor.getTokens().size(), 0);
  }

  const nullStart = new NullGroupStart(0, 3, 4, 0, "null start");
  const nullTry = new NullGroupTryStart(0, 3, 4, 0, "null try");
  const root = new StartStatementsBlockFragment(0, 1, 2, 0, "root");
  const nullEnd = new NullGroupEnd(0, 3, 4, 0, "null end", root.getGroup());

  for (const fragment of [nullStart, nullTry, nullEnd]) {
    const visitor = new TokenizeJavaFragmentVisitor(0);
    assert.throws(() => fragment.accept(visitor), { name: "NullPointerException" });
    assert.equal(fragment.lineReads, 0);
    assert.equal(visitor.getTokens().size(), 0);
  }
});
