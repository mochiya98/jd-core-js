import assert from "node:assert/strict";
import test from "node:test";

import { EndMovableJavaBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndMovableJavaBlockFragment.ts";
import { SpaceSpacerFragment } from "../../src/org/jd/core/v1/model/javafragment/SpaceSpacerFragment.ts";
import { SpacerBetweenMembersFragment } from "../../src/org/jd/core/v1/model/javafragment/SpacerBetweenMembersFragment.ts";
import { SpacerFragment } from "../../src/org/jd/core/v1/model/javafragment/SpacerFragment.ts";
import { StartMovableJavaBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartMovableJavaBlockFragment.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { TokenizeJavaFragmentVisitor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/visitor/TokenizeJavaFragmentVisitor.ts";

function tokenize(
  fragment:
    | SpacerBetweenMembersFragment
    | SpacerFragment
    | SpaceSpacerFragment,
): readonly Token[] {
  const visitor = new TokenizeJavaFragmentVisitor(0);
  fragment.accept(visitor);
  return visitor.getTokens().toArray();
}

function spacerBetweenMembers(lineCount: number): SpacerBetweenMembersFragment {
  return new SpacerBetweenMembersFragment(0, lineCount, 2_147_483_647, 7, "members");
}

function spacer(lineCount: number): SpacerFragment {
  return new SpacerFragment(0, lineCount, 2_147_483_647, 1, "spacer");
}

function spaceSpacer(lineCount: number): SpaceSpacerFragment {
  return new SpaceSpacerFragment(0, lineCount, 2_147_483_647, 2, "space spacer");
}

class SequencedMembersSpacer extends SpacerBetweenMembersFragment {
  public reads = 0;
  private readonly values: readonly number[];

  public constructor(values: readonly number[]) {
    super(0, 0, 2_147_483_647, 7, "sequenced members");
    this.values = values;
  }

  public override getLineCount(): number {
    return this.values[this.reads++]!;
  }
}

class SequencedSpacer extends SpacerFragment {
  public reads = 0;
  private readonly values: readonly number[];

  public constructor(values: readonly number[]) {
    super(0, 0, 2_147_483_647, 1, "sequenced spacer");
    this.values = values;
  }

  public override getLineCount(): number {
    return this.values[this.reads++]!;
  }
}

class SequencedSpaceSpacer extends SpaceSpacerFragment {
  public reads = 0;
  private readonly values: readonly number[];

  public constructor(values: readonly number[]) {
    super(0, 0, 2_147_483_647, 2, "sequenced space spacer");
    this.values = values;
  }

  public override getLineCount(): number {
    return this.values[this.reads++]!;
  }
}

test("spacer families preserve the exact zero, one, two, and default token mapping", () => {
  assert.deepEqual(tokenize(spacerBetweenMembers(0)), [TextToken.SPACE]);
  assert.deepEqual(tokenize(spacerBetweenMembers(1)), [NewLineToken.NEWLINE_1]);
  assert.deepEqual(tokenize(spacerBetweenMembers(2)), [NewLineToken.NEWLINE_2]);

  assert.deepEqual(tokenize(spacer(0)), []);
  assert.deepEqual(tokenize(spacer(1)), [NewLineToken.NEWLINE_1]);
  assert.deepEqual(tokenize(spacer(2)), [NewLineToken.NEWLINE_2]);

  assert.deepEqual(tokenize(spaceSpacer(0)), [TextToken.SPACE]);
  assert.deepEqual(tokenize(spaceSpacer(1)), [NewLineToken.NEWLINE_1]);
  assert.deepEqual(tokenize(spaceSpacer(2)), [NewLineToken.NEWLINE_2]);

  for (const fragment of [
    spacerBetweenMembers(-3),
    spacer(-3),
    spaceSpacer(-3),
  ]) {
    const [token] = tokenize(fragment);
    assert.ok(token instanceof NewLineToken);
    assert.notStrictEqual(token, NewLineToken.NEWLINE_1);
    assert.notStrictEqual(token, NewLineToken.NEWLINE_2);
    assert.equal(token.getCount(), -3);
  }
});

test("default branches perform the Java source's second line-count read", () => {
  const fragments = [
    new SequencedMembersSpacer([3, 4]),
    new SequencedSpacer([3, 4]),
    new SequencedSpaceSpacer([3, 4]),
  ] as const;

  for (const fragment of fragments) {
    const [token] = tokenize(fragment);
    assert.ok(token instanceof NewLineToken);
    assert.equal(token.getCount(), 4);
    assert.equal(fragment.reads, 2);
  }

  const shared = new SequencedSpacer([1, 99]);
  assert.deepEqual(tokenize(shared), [NewLineToken.NEWLINE_1]);
  assert.equal(shared.reads, 1);
});

test("default newline tokens are fresh while one and two reuse shared identities", () => {
  const visitor = new TokenizeJavaFragmentVisitor(0);
  spacerBetweenMembers(3).accept(visitor);
  spacerBetweenMembers(3).accept(visitor);
  spacer(0x1_0000_0001).accept(visitor);
  spaceSpacer(0x1_0000_0002).accept(visitor);

  const tokens = visitor.getTokens().toArray();
  assert.equal(tokens.length, 4);
  assert.ok(tokens[0] instanceof NewLineToken);
  assert.ok(tokens[1] instanceof NewLineToken);
  assert.notStrictEqual(tokens[0], tokens[1]);
  assert.equal(tokens[0].getCount(), 3);
  assert.equal(tokens[1].getCount(), 3);
  assert.strictEqual(tokens[2], NewLineToken.NEWLINE_1);
  assert.strictEqual(tokens[3], NewLineToken.NEWLINE_2);
});

test("movable Java-block sentinels emit nothing in focused upstream-style order", () => {
  const visitor = new TokenizeJavaFragmentVisitor(0);

  StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK.accept(visitor);
  spacer(1).accept(visitor);
  StartMovableJavaBlockFragment.START_MOVABLE_FIELD_BLOCK.accept(visitor);
  spacerBetweenMembers(2).accept(visitor);
  EndMovableJavaBlockFragment.END_MOVABLE_BLOCK.accept(visitor);
  spaceSpacer(0).accept(visitor);
  StartMovableJavaBlockFragment.START_MOVABLE_METHOD_BLOCK.accept(visitor);
  EndMovableJavaBlockFragment.END_MOVABLE_BLOCK.accept(visitor);

  assert.deepEqual(visitor.getTokens().toArray(), [
    NewLineToken.NEWLINE_1,
    NewLineToken.NEWLINE_2,
    TextToken.SPACE,
  ]);
});

test("movable no-op visits do not read even null fragment arguments", () => {
  const visitor = new TokenizeJavaFragmentVisitor(0);

  assert.doesNotThrow(() =>
    visitor.visitStartMovableJavaBlockFragment(
      null as unknown as StartMovableJavaBlockFragment,
    ),
  );
  assert.doesNotThrow(() =>
    visitor.visitEndMovableJavaBlockFragment(
      null as unknown as EndMovableJavaBlockFragment,
    ),
  );
  assert.equal(visitor.getTokens().size(), 0);
});

test("null spacer arguments fail before adding output", () => {
  const cases: readonly ((visitor: TokenizeJavaFragmentVisitor) => void)[] = [
    (visitor) =>
      visitor.visitSpacerBetweenMembersFragment(
        null as unknown as SpacerBetweenMembersFragment,
      ),
    (visitor) =>
      visitor.visitSpacerFragment(null as unknown as SpacerFragment),
    (visitor) =>
      visitor.visitSpaceSpacerFragment(null as unknown as SpaceSpacerFragment),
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
