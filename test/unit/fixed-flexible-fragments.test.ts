import assert from "node:assert/strict";
import test from "node:test";

import { FixedFragment } from "../../src/org/jd/core/v1/model/fragment/FixedFragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";

class TestFixedFragment extends FixedFragment {}
class TestFlexibleFragment extends FlexibleFragment {}

function recordingVisitor(calls: Array<[string, Fragment]>): FragmentVisitor {
  return {
    visitFlexibleFragment(fragment) {
      calls.push(["FlexibleFragment", fragment]);
    },
    visitEndFlexibleBlockFragment(fragment) {
      calls.push(["EndFlexibleBlockFragment", fragment]);
    },
    visitEndMovableBlockFragment(fragment) {
      calls.push(["EndMovableBlockFragment", fragment]);
    },
    visitSpacerBetweenMovableBlocksFragment(fragment) {
      calls.push(["SpacerBetweenMovableBlocksFragment", fragment]);
    },
    visitStartFlexibleBlockFragment(fragment) {
      calls.push(["StartFlexibleBlockFragment", fragment]);
    },
    visitStartMovableBlockFragment(fragment) {
      calls.push(["StartMovableBlockFragment", fragment]);
    },
    visitFixedFragment(fragment) {
      calls.push(["FixedFragment", fragment]);
    },
  };
}

test("FixedFragment preserves signed Java int state, text, and base dispatch", () => {
  const fragment = new TestFixedFragment(0x1_0000_0001, 0xffff_ffff);
  const calls: Array<[string, Fragment]> = [];

  assert.equal(fragment.getFirstLineNumber(), 1);
  assert.equal(fragment.getLastLineNumber(), -1);
  assert.equal(
    fragment.toString(),
    "{first-line-number=1, last-line-number=-1}",
  );

  fragment.accept(recordingVisitor(calls));
  assert.deepEqual(calls, [["FixedFragment", fragment]]);
});

test("FlexibleFragment preserves constructor state, bounds, reset, force non-use, label text, and base dispatch", () => {
  const fragment = new TestFlexibleFragment(1, 2, 3, 4, "Layout");
  const calls: Array<[string, Fragment]> = [];

  assert.equal(fragment.getMinimalLineCount(), 1);
  assert.equal(fragment.getMaximalLineCount(), 3);
  assert.equal(fragment.getInitialLineCount(), 2);
  assert.equal(fragment.getLineCount(), 2);
  assert.equal(fragment.getWeight(), 4);
  assert.equal(fragment.getLabel(), "Layout");
  assert.equal(
    fragment.toString(),
    "{minimal-line-count=1, maximal-line-count=3, initial-line-count=2, line-count=2, weight=4, label='Layout'}",
  );

  assert.equal(fragment.incLineCount(false), true);
  assert.equal(fragment.getLineCount(), 3);
  assert.equal(fragment.incLineCount(true), false);
  assert.equal(fragment.getLineCount(), 3);
  assert.equal(fragment.decLineCount(true), true);
  assert.equal(fragment.decLineCount(false), true);
  assert.equal(fragment.getLineCount(), 1);
  assert.equal(fragment.decLineCount(true), false);
  assert.equal(fragment.getLineCount(), 1);

  fragment.resetLineCount();
  assert.equal(fragment.getLineCount(), 2);

  fragment.accept(recordingVisitor(calls));
  assert.deepEqual(calls, [["FlexibleFragment", fragment]]);
});

test("FlexibleFragment coerces all Java int fields and omits a null label", () => {
  const fragment = new TestFlexibleFragment(
    0x1_0000_0001,
    0xffff_ffff,
    0x1_0000_0002,
    0xffff_fffe,
    null,
  );

  assert.equal(fragment.getMinimalLineCount(), 1);
  assert.equal(fragment.getInitialLineCount(), -1);
  assert.equal(fragment.getLineCount(), -1);
  assert.equal(fragment.getMaximalLineCount(), 2);
  assert.equal(fragment.getWeight(), -2);
  assert.equal(fragment.getLabel(), null);
  assert.equal(
    fragment.toString(),
    "{minimal-line-count=1, maximal-line-count=2, initial-line-count=-1, line-count=-1, weight=-2}",
  );
});

test("FlexibleFragment toString uses virtual getters but appends the stored label", () => {
  class VirtualFlexibleFragment extends TestFlexibleFragment {
    public override getMinimalLineCount(): number { return 11; }
    public override getMaximalLineCount(): number { return 13; }
    public override getInitialLineCount(): number { return 12; }
    public override getLineCount(): number { return 14; }
    public override getWeight(): number { return 15; }
    public override getLabel(): string | null { return "virtual"; }
  }

  const fragment = new VirtualFlexibleFragment(1, 2, 3, 4, null);

  assert.equal(
    fragment.toString(),
    "{minimal-line-count=11, maximal-line-count=13, initial-line-count=12, line-count=14, weight=15, label='null'}",
  );
});

test("base fragment accept methods fail only when dereferencing a null visitor", () => {
  const fixed = new TestFixedFragment(1, 2);
  const flexible = new TestFlexibleFragment(0, 0, 1, 1, null);

  assert.throws(
    () => fixed.accept(null as unknown as FragmentVisitor),
    TypeError,
  );
  assert.throws(
    () => flexible.accept(null as unknown as FragmentVisitor),
    TypeError,
  );
});
