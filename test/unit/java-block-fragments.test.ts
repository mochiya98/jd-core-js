import assert from "node:assert/strict";
import test from "node:test";

import { EndFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndFlexibleBlockFragment.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import { StartFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartFlexibleBlockFragment.ts";
import { EndBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBlockFragment.ts";
import { EndBlockInParameterFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBlockInParameterFragment.ts";
import type { JavaFragment } from "../../src/org/jd/core/v1/model/javafragment/JavaFragment.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";
import { StartBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartBlockFragment.ts";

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
    visitEndBlockInParameterFragment(fragment) { calls.push(["EndBlockInParameterFragment", fragment]); },
    visitEndBlockFragment(fragment) { calls.push(["EndBlockFragment", fragment]); },
    visitEndBodyInParameterFragment() {},
    visitEndMovableJavaBlockFragment() {},
    visitEndSingleStatementBlockFragment() {},
    visitEndStatementsBlockFragment() {},
    visitImportsFragment() {},
    visitLineNumberTokensFragment() {},
    visitSpacerBetweenMembersFragment() {},
    visitSpacerFragment() {},
    visitSpaceSpacerFragment() {},
    visitStartBlockFragment(fragment) { calls.push(["StartBlockFragment", fragment]); },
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

test("array and lambda block fragments preserve signed state and bidirectional caller identity", () => {
  const start = new StartBlockFragment(
    0x1_0000_0000,
    0x1_0000_0001,
    0x1_0000_0002,
    0x1_0000_0003,
    "Start",
  );

  assert.ok(start instanceof StartFlexibleBlockFragment);
  assert.strictEqual(start.getEndArrayInitializerBlockFragment(), null);
  assert.deepEqual(
    [
      start.getMinimalLineCount(),
      start.getInitialLineCount(),
      start.getLineCount(),
      start.getMaximalLineCount(),
      start.getWeight(),
      start.getLabel(),
    ],
    [0, 1, 1, 2, 3, "Start"],
  );

  const end = new EndBlockFragment(0, 0, 2, 4, "End", start);
  assert.ok(end instanceof EndFlexibleBlockFragment);
  assert.strictEqual(start.getEndArrayInitializerBlockFragment(), end);
  assert.strictEqual(end.getStartArrayInitializerBlockFragment(), start);

  start.setLineCount(0x1_0000_0001);
  end.setLineCount(0xffff_ffff);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, -1]);

  start.setEndArrayInitializerBlockFragment(null as unknown as EndBlockFragment);
  assert.strictEqual(start.getEndArrayInitializerBlockFragment(), null);
  start.setEndArrayInitializerBlockFragment(end);
  assert.strictEqual(start.getEndArrayInitializerBlockFragment(), end);
});

test("start block line changes synchronize only the source-defined non-forced transitions", () => {
  const start = new StartBlockFragment(0, 0, 3, 0, null);
  const end = new EndBlockFragment(0, 0, 3, 0, null, start);

  assert.equal(start.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 1]);

  end.setLineCount(0);
  assert.equal(start.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [2, 0]);

  assert.equal(start.decLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 1]);

  end.setLineCount(0);
  assert.equal(start.incLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [2, 0]);
  assert.equal(start.decLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 0]);
});

test("start block null failures occur after the source line-count mutation and bounds avoid dereference", () => {
  const increment = new StartBlockFragment(0, 0, 2, 0, null);
  assert.throws(() => increment.incLineCount(false), TypeError);
  assert.equal(increment.getLineCount(), 1);

  const decrement = new StartBlockFragment(0, 2, 2, 0, null);
  assert.throws(() => decrement.decLineCount(false), TypeError);
  assert.equal(decrement.getLineCount(), 1);

  const forced = new StartBlockFragment(0, 0, 2, 0, null);
  assert.equal(forced.incLineCount(true), true);
  assert.equal(forced.getLineCount(), 1);

  const bounded = new StartBlockFragment(0, 0, 0, 0, null);
  assert.equal(bounded.incLineCount(false), false);
  assert.equal(bounded.decLineCount(false), false);
  assert.equal(bounded.getLineCount(), 0);
});

test("end block line changes deliberately do not synchronize the start", () => {
  const start = new StartBlockFragment(0, 0, 2, 0, null);
  const end = new EndBlockFragment(0, 0, 2, 0, null, start);

  assert.equal(end.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [0, 1]);
  assert.equal(end.decLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [0, 0]);
  assert.equal(end.incLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [0, 1]);

  assert.throws(
    () => new EndBlockFragment(0, 0, 1, 0, null, null as unknown as StartBlockFragment),
    TypeError,
  );
});

test("block fragments retain inherited fragment dispatch and exact Java-fragment subtype dispatch", () => {
  const start = new StartBlockFragment(0, 0, 1, 0, null);
  const end = new EndBlockFragment(0, 0, 1, 0, null, start);
  const parameterEnd = new EndBlockInParameterFragment(0, 0, 1, 0, null, start);
  const fragmentCalls: Array<[string, Fragment]> = [];
  const javaCalls: Array<[string, JavaFragment]> = [];

  const ordinaryVisitor = fragmentVisitor(fragmentCalls);
  start.accept(ordinaryVisitor);
  end.accept(ordinaryVisitor);
  parameterEnd.accept(ordinaryVisitor);

  const javaVisitor = javaFragmentVisitor(javaCalls);
  start.accept(javaVisitor);
  end.accept(javaVisitor);
  parameterEnd.accept(javaVisitor);

  assert.deepEqual(fragmentCalls, [
    ["StartFlexibleBlockFragment", start],
    ["EndFlexibleBlockFragment", end],
    ["EndFlexibleBlockFragment", parameterEnd],
  ]);
  assert.deepEqual(javaCalls, [
    ["StartBlockFragment", start],
    ["EndBlockFragment", end],
    ["EndBlockInParameterFragment", parameterEnd],
  ]);

  for (const fragment of [start, end, parameterEnd]) {
    assert.throws(() => fragment.accept(null as unknown as FragmentVisitor), TypeError);
    assert.throws(() => fragment.accept(null as unknown as JavaFragmentVisitor), TypeError);
  }
});
