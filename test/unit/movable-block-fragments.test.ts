import assert from "node:assert/strict";
import test from "node:test";

import { EndMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndMovableBlockFragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import { SpacerBetweenMovableBlocksFragment } from "../../src/org/jd/core/v1/model/fragment/SpacerBetweenMovableBlocksFragment.ts";
import { StartMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartMovableBlockFragment.ts";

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

test("movable block fragments preserve type, inherited state, text, and exact dispatch", () => {
  const start = new StartMovableBlockFragment(0x1_0000_0002);
  const end = new EndMovableBlockFragment();
  const calls: Array<[string, Fragment]> = [];
  const visitor = recordingVisitor(calls);

  assert.ok(start instanceof FlexibleFragment);
  assert.ok(end instanceof FlexibleFragment);
  assert.equal(start.getType(), 2);
  assert.deepEqual(
    [
      start.getMinimalLineCount(),
      start.getInitialLineCount(),
      start.getLineCount(),
      start.getMaximalLineCount(),
      start.getWeight(),
      start.getLabel(),
      start.toString(),
    ],
    [0, 0, 0, 0, 0, "Start movable block", "{start-movable-block}"],
  );
  assert.deepEqual(
    [
      end.getMinimalLineCount(),
      end.getInitialLineCount(),
      end.getLineCount(),
      end.getMaximalLineCount(),
      end.getWeight(),
      end.getLabel(),
      end.toString(),
    ],
    [0, 0, 0, 0, 0, "End movable block", "{end-movable-block}"],
  );

  start.accept(visitor);
  end.accept(visitor);

  assert.deepEqual(calls, [
    ["StartMovableBlockFragment", start],
    ["EndMovableBlockFragment", end],
  ]);
});

test("movable spacer directly replaces initial and current line counts", () => {
  const spacer = new SpacerBetweenMovableBlocksFragment(
    0,
    2,
    0x7fff_ffff,
    7,
    "Spacer",
  );
  const calls: Array<[string, Fragment]> = [];

  assert.equal(spacer.decLineCount(false), true);
  assert.equal(spacer.getLineCount(), 1);

  spacer.setInitialLineCount(0xffff_ffff);

  assert.equal(spacer.getInitialLineCount(), -1);
  assert.equal(spacer.getLineCount(), -1);
  assert.equal(spacer.getLabel(), "Spacer");
  spacer.incLineCount(true);
  spacer.resetLineCount();
  assert.equal(spacer.getLineCount(), -1);

  spacer.accept(recordingVisitor(calls));
  assert.deepEqual(calls, [["SpacerBetweenMovableBlocksFragment", spacer]]);
});

test("movable fragment accept methods fail only at null visitor dereference", () => {
  const start = new StartMovableBlockFragment(1);
  const end = new EndMovableBlockFragment();
  const spacer = new SpacerBetweenMovableBlocksFragment(0, 0, 0, 0, null);

  assert.throws(() => start.accept(null as unknown as FragmentVisitor), TypeError);
  assert.throws(() => end.accept(null as unknown as FragmentVisitor), TypeError);
  assert.throws(() => spacer.accept(null as unknown as FragmentVisitor), TypeError);
});
