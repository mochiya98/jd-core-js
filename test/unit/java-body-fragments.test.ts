import assert from "node:assert/strict";
import test from "node:test";

import { EndFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndFlexibleBlockFragment.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import { StartFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartFlexibleBlockFragment.ts";
import { EndBodyFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBodyFragment.ts";
import { EndBodyInParameterFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBodyInParameterFragment.ts";
import type { JavaFragment } from "../../src/org/jd/core/v1/model/javafragment/JavaFragment.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";
import { StartBodyFragment } from "../../src/org/jd/core/v1/model/javafragment/StartBodyFragment.ts";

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
    visitEndBodyFragment(fragment) { calls.push(["EndBodyFragment", fragment]); },
    visitEndBlockInParameterFragment() {},
    visitEndBlockFragment() {},
    visitEndBodyInParameterFragment(fragment) { calls.push(["EndBodyInParameterFragment", fragment]); },
    visitEndMovableJavaBlockFragment() {},
    visitEndSingleStatementBlockFragment() {},
    visitEndStatementsBlockFragment() {},
    visitImportsFragment() {},
    visitLineNumberTokensFragment() {},
    visitSpacerBetweenMembersFragment() {},
    visitSpacerFragment() {},
    visitSpaceSpacerFragment() {},
    visitStartBlockFragment() {},
    visitStartBodyFragment(fragment) { calls.push(["StartBodyFragment", fragment]); },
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

test("body fragments preserve signed state, constructor-installed links, and a package-narrow setter", () => {
  const start = new StartBodyFragment(
    0x1_0000_0000,
    0x1_0000_0001,
    0x1_0000_0003,
    0x1_0000_0004,
    "Start",
  );

  assert.ok(start instanceof StartFlexibleBlockFragment);
  assert.strictEqual(start.getEndBodyFragment(), null);
  assert.deepEqual(
    [
      start.getMinimalLineCount(),
      start.getInitialLineCount(),
      start.getLineCount(),
      start.getMaximalLineCount(),
      start.getWeight(),
      start.getLabel(),
    ],
    [0, 1, 1, 3, 4, "Start"],
  );

  if (false) {
    // @ts-expect-error Java's package-private setter is not public TypeScript API.
    start.setEndBodyFragment(null);
  }

  const end = new EndBodyFragment(0, 0, 3, 5, "End", start);
  assert.ok(end instanceof EndFlexibleBlockFragment);
  assert.strictEqual(start.getEndBodyFragment(), end);
  assert.strictEqual(end.getStartBodyFragment(), start);

  const parameterEnd = new EndBodyInParameterFragment(
    0,
    0,
    3,
    6,
    "Parameter",
    start,
  );
  assert.strictEqual(start.getEndBodyFragment(), parameterEnd);
  assert.strictEqual(parameterEnd.getStartBodyFragment(), start);

  start.setLineCount(0x1_0000_0001);
  end.setLineCount(0xffff_ffff);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, -1]);
});

test("start body line changes synchronize only source-defined non-forced transitions", () => {
  const start = new StartBodyFragment(0, 0, 3, 0, null);
  const end = new EndBodyFragment(0, 0, 3, 0, null, start);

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

test("start body null failures occur after mutation while bounds avoid dereference", () => {
  const increment = new StartBodyFragment(0, 0, 2, 0, null);
  assert.throws(() => increment.incLineCount(false), TypeError);
  assert.equal(increment.getLineCount(), 1);

  const decrement = new StartBodyFragment(0, 2, 2, 0, null);
  assert.throws(() => decrement.decLineCount(false), TypeError);
  assert.equal(decrement.getLineCount(), 1);

  const forced = new StartBodyFragment(0, 0, 2, 0, null);
  assert.equal(forced.incLineCount(true), true);
  assert.equal(forced.getLineCount(), 1);

  const bounded = new StartBodyFragment(0, 0, 0, 0, null);
  assert.equal(bounded.incLineCount(false), false);
  assert.equal(bounded.decLineCount(false), false);
  assert.equal(bounded.getLineCount(), 0);
});

test("ordinary body ends synchronize the start unless forced", () => {
  const start = new StartBodyFragment(0, 0, 3, 0, null);
  const end = new EndBodyFragment(0, 0, 3, 0, null, start);

  assert.equal(end.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 1]);

  start.setLineCount(0);
  assert.equal(end.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [0, 2]);
  assert.equal(end.decLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [0, 1]);

  start.setLineCount(1);
  assert.equal(end.decLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [0, 0]);

  start.setLineCount(0);
  assert.equal(end.incLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [0, 1]);
  start.setLineCount(1);
  assert.equal(end.decLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 0]);

  assert.throws(
    () => new EndBodyFragment(0, 0, 1, 0, null, null as unknown as StartBodyFragment),
    TypeError,
  );
});

test("parameter body ends suppress start synchronization for forced and non-forced changes", () => {
  const start = new StartBodyFragment(0, 0, 2, 0, null);
  const end = new EndBodyInParameterFragment(0, 0, 2, 0, null, start);

  assert.equal(end.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [0, 1]);

  start.setLineCount(1);
  assert.equal(end.decLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 0]);

  assert.equal(end.incLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 1]);
  assert.equal(end.decLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 0]);
});

test("body fragments retain inherited fragment dispatch and exact Java-fragment subtype dispatch", () => {
  const start = new StartBodyFragment(0, 0, 1, 0, null);
  const end = new EndBodyFragment(0, 0, 1, 0, null, start);
  const parameterEnd = new EndBodyInParameterFragment(0, 0, 1, 0, null, start);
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
    ["StartBodyFragment", start],
    ["EndBodyFragment", end],
    ["EndBodyInParameterFragment", parameterEnd],
  ]);

  for (const fragment of [start, end, parameterEnd]) {
    assert.throws(() => fragment.accept(null as unknown as FragmentVisitor), TypeError);
    assert.throws(() => fragment.accept(null as unknown as JavaFragmentVisitor), TypeError);
  }
});
