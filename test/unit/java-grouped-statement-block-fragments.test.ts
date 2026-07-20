import assert from "node:assert/strict";
import test from "node:test";

import type { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import { EndFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndFlexibleBlockFragment.ts";
import { StartFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartFlexibleBlockFragment.ts";
import { EndStatementsBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndStatementsBlockFragment.ts";
import type { JavaFragment } from "../../src/org/jd/core/v1/model/javafragment/JavaFragment.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";
import {
  StartStatementsBlockFragment,
  type StartStatementsBlockFragmentGroup,
} from "../../src/org/jd/core/v1/model/javafragment/StartStatementsBlockFragment.ts";
import { StartStatementsDoWhileBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsDoWhileBlockFragment.ts";
import { StartStatementsInfiniteForBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsInfiniteForBlockFragment.ts";
import { StartStatementsInfiniteWhileBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsInfiniteWhileBlockFragment.ts";
import { StartStatementsTryBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsTryBlockFragment.ts";
import type { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

function fragmentVisitor(calls: Array<[string, Fragment]>): FragmentVisitor {
  return {
    visitFlexibleFragment(fragment) { calls.push(["FlexibleFragment", fragment]); },
    visitEndFlexibleBlockFragment(fragment) { calls.push(["EndFlexibleBlockFragment", fragment]); },
    visitEndMovableBlockFragment(fragment) { calls.push(["EndMovableBlockFragment", fragment]); },
    visitSpacerBetweenMovableBlocksFragment(fragment) { calls.push(["SpacerBetweenMovableBlocksFragment", fragment]); },
    visitStartFlexibleBlockFragment(fragment) { calls.push(["StartFlexibleBlockFragment", fragment]); },
    visitStartMovableBlockFragment(fragment) { calls.push(["StartMovableBlockFragment", fragment]); },
    visitFixedFragment(fragment) { calls.push(["FixedFragment", fragment]); },
  };
}

function javaFragmentVisitor(calls: Array<[string, JavaFragment]>): JavaFragmentVisitor {
  return {
    visitEndBodyFragment() {},
    visitEndBlockInParameterFragment() {},
    visitEndBlockFragment() {},
    visitEndBodyInParameterFragment() {},
    visitEndMovableJavaBlockFragment() {},
    visitEndSingleStatementBlockFragment() {},
    visitEndStatementsBlockFragment(fragment) { calls.push(["EndStatementsBlockFragment", fragment]); },
    visitImportsFragment() {},
    visitLineNumberTokensFragment() {},
    visitSpacerBetweenMembersFragment() {},
    visitSpacerFragment() {},
    visitSpaceSpacerFragment() {},
    visitStartBlockFragment() {},
    visitStartBodyFragment() {},
    visitStartMovableJavaBlockFragment() {},
    visitStartSingleStatementBlockFragment() {},
    visitStartStatementsBlockFragment(fragment) { calls.push(["StartStatementsBlockFragment", fragment]); },
    visitStartStatementsDoWhileBlockFragment(fragment) { calls.push(["StartStatementsDoWhileBlockFragment", fragment]); },
    visitStartStatementsInfiniteForBlockFragment(fragment) { calls.push(["StartStatementsInfiniteForBlockFragment", fragment]); },
    visitStartStatementsInfiniteWhileBlockFragment(fragment) { calls.push(["StartStatementsInfiniteWhileBlockFragment", fragment]); },
    visitStartStatementsTryBlockFragment(fragment) { calls.push(["StartStatementsTryBlockFragment", fragment]); },
    visitTokensFragment() {},
  };
}

class RecordingStartFragment extends StartStatementsBlockFragment {
  private readonly marker: string;
  private readonly calls: string[];

  public constructor(
    marker: string,
    lineCount: number,
    calls: string[],
    group?: StartStatementsBlockFragmentGroup,
  ) {
    if (group === undefined) {
      super(0, lineCount, 10, 0, marker);
    } else {
      super(0, lineCount, 10, 0, marker, group);
    }
    this.marker = marker;
    this.calls = calls;
  }

  public override getLineCount(): number {
    this.calls.push(this.marker);
    return super.getLineCount();
  }
}

class RecordingEndFragment extends EndStatementsBlockFragment {
  private readonly marker: string;
  private readonly calls: string[];

  public constructor(
    marker: string,
    lineCount: number,
    calls: string[],
    group: StartStatementsBlockFragmentGroup,
  ) {
    super(0, lineCount, 10, 0, marker, group);
    this.marker = marker;
    this.calls = calls;
  }

  public override getLineCount(): number {
    this.calls.push(this.marker);
    return super.getLineCount();
  }
}

test("grouped statement fragments retain one shared ordered group and cache its first minimum", () => {
  const calls: string[] = [];
  const first = new RecordingStartFragment("first", 3, calls);
  const group = first.getGroup();
  const second = new RecordingStartFragment("second", 1, calls, group);
  const end = new RecordingEndFragment("end", 2, calls, group);

  assert.strictEqual(first.getGroup(), group);
  assert.strictEqual(second.getGroup(), group);
  assert.strictEqual(end.getGroup(), group);
  assert.equal(group.getMinimalLineCount(), 1);
  assert.deepEqual(calls, ["first", "first", "second", "second", "end"]);

  first.decLineCount(false);
  second.incLineCount(false);
  end.incLineCount(false);
  const late = new RecordingStartFragment("late", -5, calls, group);
  calls.length = 0;

  assert.strictEqual(late.getGroup(), group);
  assert.equal(group.getMinimalLineCount(), 1);
  assert.deepEqual(calls, []);
});

test("a group emptied before its first read retains Java Integer.MAX_VALUE", () => {
  const start = new StartStatementsBlockFragment(0, 1, 2, 3, null);
  const group = start.getGroup();

  if (false) {
    // @ts-expect-error Java's Group constructor is package-private.
    new StartStatementsBlockFragment.Group(start);
    // @ts-expect-error Java's Group.add method is package-private.
    group.add(start);
  }

  const internals = group as unknown as {
    fragments: DefaultList<FlexibleFragment>;
    add(fragment: FlexibleFragment): void;
  };
  internals.fragments.clear();

  assert.equal(group.getMinimalLineCount(), 2_147_483_647);
  internals.add(start);
  assert.equal(group.getMinimalLineCount(), 1);
  assert.equal(group.getMinimalLineCount(), 1);
});

test("an all-maximum group keeps the sentinel and rescans every read", () => {
  const calls: string[] = [];
  const maximum = new RecordingStartFragment(
    "maximum",
    2_147_483_647,
    calls,
  );

  assert.equal(maximum.getGroup().getMinimalLineCount(), 2_147_483_647);
  assert.deepEqual(calls, ["maximum"]);
  calls.length = 0;
  assert.equal(maximum.getGroup().getMinimalLineCount(), 2_147_483_647);
  assert.deepEqual(calls, ["maximum"]);
});

test("all grouped start subclasses preserve constructors, signed state, and group adoption", () => {
  const root = new StartStatementsBlockFragment(
    0x1_0000_0000,
    0x1_0000_0001,
    0x1_0000_0003,
    0x1_0000_0004,
    "root",
  );
  const group = root.getGroup();
  const doWhile = new StartStatementsDoWhileBlockFragment(0, 2, 3, 4, "do", group);
  const infiniteFor = new StartStatementsInfiniteForBlockFragment(0, 3, 4, 5, "for", group);
  const infiniteWhile = new StartStatementsInfiniteWhileBlockFragment(0, 4, 5, 6, "while", group);
  const tryBlock = new StartStatementsTryBlockFragment(0, 5, 6, 7, "try", group);
  const standalone = [
    new StartStatementsDoWhileBlockFragment(0, 1, 2, 3, null),
    new StartStatementsInfiniteForBlockFragment(0, 1, 2, 3, null),
    new StartStatementsInfiniteWhileBlockFragment(0, 1, 2, 3, null),
    new StartStatementsTryBlockFragment(0, 1, 2, 3, null),
  ];

  assert.ok(root instanceof StartFlexibleBlockFragment);
  assert.deepEqual(
    [root.getMinimalLineCount(), root.getInitialLineCount(), root.getLineCount(), root.getMaximalLineCount(), root.getWeight()],
    [0, 1, 1, 3, 4],
  );
  for (const fragment of [doWhile, infiniteFor, infiniteWhile, tryBlock]) {
    assert.strictEqual(fragment.getGroup(), group);
  }
  for (const fragment of standalone) {
    assert.notStrictEqual(fragment.getGroup(), group);
  }

  const end = new EndStatementsBlockFragment(0, 1, 2, 8, "end", group);
  assert.ok(end instanceof EndFlexibleBlockFragment);
  assert.strictEqual(end.getGroup(), group);
  assert.throws(
    () => new StartStatementsBlockFragment(0, 0, 1, 0, null, null as unknown as StartStatementsBlockFragmentGroup),
    TypeError,
  );
  assert.throws(
    () => new EndStatementsBlockFragment(0, 0, 1, 0, null, null as unknown as StartStatementsBlockFragmentGroup),
    TypeError,
  );
});

test("grouped statement fragments preserve inherited and exact Java-fragment dispatch", () => {
  const start = new StartStatementsBlockFragment(0, 1, 2, 0, null);
  const group = start.getGroup();
  const doWhile = new StartStatementsDoWhileBlockFragment(0, 1, 2, 0, null, group);
  const infiniteFor = new StartStatementsInfiniteForBlockFragment(0, 1, 2, 0, null, group);
  const infiniteWhile = new StartStatementsInfiniteWhileBlockFragment(0, 1, 2, 0, null, group);
  const tryBlock = new StartStatementsTryBlockFragment(0, 1, 2, 0, null, group);
  const end = new EndStatementsBlockFragment(0, 1, 2, 0, null, group);
  const fragments = [start, doWhile, infiniteFor, infiniteWhile, tryBlock, end];
  const fragmentCalls: Array<[string, Fragment]> = [];
  const javaCalls: Array<[string, JavaFragment]> = [];

  const ordinaryVisitor = fragmentVisitor(fragmentCalls);
  const javaVisitor = javaFragmentVisitor(javaCalls);
  for (const fragment of fragments) {
    fragment.accept(ordinaryVisitor);
    fragment.accept(javaVisitor);
  }

  assert.deepEqual(fragmentCalls, [
    ["StartFlexibleBlockFragment", start],
    ["StartFlexibleBlockFragment", doWhile],
    ["StartFlexibleBlockFragment", infiniteFor],
    ["StartFlexibleBlockFragment", infiniteWhile],
    ["StartFlexibleBlockFragment", tryBlock],
    ["EndFlexibleBlockFragment", end],
  ]);
  assert.deepEqual(javaCalls, [
    ["StartStatementsBlockFragment", start],
    ["StartStatementsDoWhileBlockFragment", doWhile],
    ["StartStatementsInfiniteForBlockFragment", infiniteFor],
    ["StartStatementsInfiniteWhileBlockFragment", infiniteWhile],
    ["StartStatementsTryBlockFragment", tryBlock],
    ["EndStatementsBlockFragment", end],
  ]);

  for (const fragment of fragments) {
    assert.throws(() => fragment.accept(null as unknown as FragmentVisitor), TypeError);
    assert.throws(() => fragment.accept(null as unknown as JavaFragmentVisitor), TypeError);
  }
});
