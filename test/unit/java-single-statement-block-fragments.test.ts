import assert from "node:assert/strict";
import test from "node:test";

import { EndFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndFlexibleBlockFragment.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import { StartFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartFlexibleBlockFragment.ts";
import { EndSingleStatementBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndSingleStatementBlockFragment.ts";
import type { JavaFragment } from "../../src/org/jd/core/v1/model/javafragment/JavaFragment.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";
import { StartSingleStatementBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartSingleStatementBlockFragment.ts";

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

function javaFragmentVisitor(
  calls: Array<[string, JavaFragment]>,
): JavaFragmentVisitor {
  return {
    visitEndBodyFragment() {},
    visitEndBlockInParameterFragment() {},
    visitEndBlockFragment() {},
    visitEndBodyInParameterFragment() {},
    visitEndMovableJavaBlockFragment() {},
    visitEndSingleStatementBlockFragment(fragment) {
      calls.push(["EndSingleStatementBlockFragment", fragment]);
    },
    visitEndStatementsBlockFragment() {},
    visitImportsFragment() {},
    visitLineNumberTokensFragment() {},
    visitSpacerBetweenMembersFragment() {},
    visitSpacerFragment() {},
    visitSpaceSpacerFragment() {},
    visitStartBlockFragment() {},
    visitStartBodyFragment() {},
    visitStartMovableJavaBlockFragment() {},
    visitStartSingleStatementBlockFragment(fragment) {
      calls.push(["StartSingleStatementBlockFragment", fragment]);
    },
    visitStartStatementsBlockFragment() {},
    visitStartStatementsDoWhileBlockFragment() {},
    visitStartStatementsInfiniteForBlockFragment() {},
    visitStartStatementsInfiniteWhileBlockFragment() {},
    visitStartStatementsTryBlockFragment() {},
    visitTokensFragment() {},
  };
}

test("single-statement block fragments preserve signed state and caller-controlled links", () => {
  const start = new StartSingleStatementBlockFragment(
    0x1_0000_0000,
    0x1_0000_0001,
    0x1_0000_0003,
    0x1_0000_0004,
    "Start",
  );

  assert.ok(start instanceof StartFlexibleBlockFragment);
  assert.strictEqual(start.getEndSingleStatementBlockFragment(), null);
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

  const end = new EndSingleStatementBlockFragment(0, 0, 3, 5, "End", start);
  assert.ok(end instanceof EndFlexibleBlockFragment);
  assert.strictEqual(start.getEndSingleStatementBlockFragment(), end);
  assert.strictEqual(end.getStartSingleStatementBlockFragment(), start);

  start.setEndSingleStatementBlockFragment(
    null as unknown as EndSingleStatementBlockFragment,
  );
  assert.strictEqual(start.getEndSingleStatementBlockFragment(), null);
  start.setEndSingleStatementBlockFragment(end);

  start.setLineCount(0x1_0000_0001);
  end.setLineCount(0xffff_ffff);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, -1]);
});

test("start increments synchronize every non-forced transition when the end is zero", () => {
  const start = new StartSingleStatementBlockFragment(0, 0, 4, 0, null);
  const end = new EndSingleStatementBlockFragment(0, 0, 4, 0, null, start);

  assert.equal(start.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 1]);

  end.setLineCount(0);
  assert.equal(start.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [2, 1]);

  end.setLineCount(2);
  assert.equal(start.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [3, 2]);

  end.setLineCount(0);
  assert.equal(start.incLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [4, 0]);
  assert.equal(start.incLineCount(false), false);
});

test("start decrements synchronize only the non-forced transition to one", () => {
  const start = new StartSingleStatementBlockFragment(0, 3, 4, 0, null);
  const end = new EndSingleStatementBlockFragment(0, 0, 4, 0, null, start);

  assert.equal(start.decLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [2, 0]);

  assert.equal(start.decLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 1]);

  end.setLineCount(0);
  start.setLineCount(2);
  assert.equal(start.decLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 0]);

  start.setLineCount(0);
  assert.equal(start.decLineCount(false), false);
});

test("unlinked start failures occur only after source-defined mutations and dereferences", () => {
  const increment = new StartSingleStatementBlockFragment(0, 0, 2, 0, null);
  assert.throws(() => increment.incLineCount(false), TypeError);
  assert.equal(increment.getLineCount(), 1);

  const decrementToOne = new StartSingleStatementBlockFragment(0, 2, 3, 0, null);
  assert.throws(() => decrementToOne.decLineCount(false), TypeError);
  assert.equal(decrementToOne.getLineCount(), 1);

  const decrementToTwo = new StartSingleStatementBlockFragment(0, 3, 3, 0, null);
  assert.equal(decrementToTwo.decLineCount(false), true);
  assert.equal(decrementToTwo.getLineCount(), 2);

  const forced = new StartSingleStatementBlockFragment(0, 0, 2, 0, null);
  assert.equal(forced.incLineCount(true), true);
  assert.equal(forced.getLineCount(), 1);

  const bounded = new StartSingleStatementBlockFragment(0, 0, 0, 0, null);
  assert.equal(bounded.incLineCount(false), false);
  assert.equal(bounded.decLineCount(false), false);
});

test("end transitions synchronize only the source-defined start zero states", () => {
  const start = new StartSingleStatementBlockFragment(0, 0, 4, 0, null);
  const end = new EndSingleStatementBlockFragment(0, 0, 4, 0, null, start);

  assert.equal(end.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 1]);

  start.setLineCount(0);
  assert.equal(end.incLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [1, 2]);

  start.setLineCount(7);
  assert.equal(end.decLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [7, 1]);

  assert.equal(end.decLineCount(false), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [0, 0]);

  start.setLineCount(7);
  assert.equal(end.incLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [7, 1]);
  assert.equal(end.decLineCount(true), true);
  assert.deepEqual([start.getLineCount(), end.getLineCount()], [7, 0]);
  assert.equal(end.decLineCount(false), false);
});

test("end construction with a null start fails at link installation", () => {
  assert.throws(
    () => new EndSingleStatementBlockFragment(
      0,
      0,
      1,
      0,
      null,
      null as unknown as StartSingleStatementBlockFragment,
    ),
    TypeError,
  );
});

test("single-statement fragments preserve base and exact Java-fragment dispatch", () => {
  const start = new StartSingleStatementBlockFragment(0, 1, 2, 0, null);
  const end = new EndSingleStatementBlockFragment(0, 0, 1, 0, null, start);
  const fragmentCalls: Array<[string, Fragment]> = [];
  const javaCalls: Array<[string, JavaFragment]> = [];

  start.accept(fragmentVisitor(fragmentCalls));
  end.accept(fragmentVisitor(fragmentCalls));
  start.accept(javaFragmentVisitor(javaCalls));
  end.accept(javaFragmentVisitor(javaCalls));

  assert.deepEqual(fragmentCalls, [
    ["StartFlexibleBlockFragment", start],
    ["EndFlexibleBlockFragment", end],
  ]);
  assert.deepEqual(javaCalls, [
    ["StartSingleStatementBlockFragment", start],
    ["EndSingleStatementBlockFragment", end],
  ]);

  assert.throws(
    () => start.accept(null as unknown as FragmentVisitor),
    TypeError,
  );
  assert.throws(
    () => start.accept(null as unknown as JavaFragmentVisitor),
    TypeError,
  );
  assert.throws(
    () => end.accept(null as unknown as FragmentVisitor),
    TypeError,
  );
  assert.throws(
    () => end.accept(null as unknown as JavaFragmentVisitor),
    TypeError,
  );
});
