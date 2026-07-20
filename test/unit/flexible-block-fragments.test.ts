import assert from "node:assert/strict";
import test from "node:test";

import { EndFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndFlexibleBlockFragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import { StartFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartFlexibleBlockFragment.ts";

class TestStartFlexibleBlockFragment extends StartFlexibleBlockFragment {
  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);
  }
}

class TestEndFlexibleBlockFragment extends EndFlexibleBlockFragment {
  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);
  }
}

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

test("flexible block fragment bases preserve inheritance, inherited state, and distinct dispatch", () => {
  const start = new TestStartFlexibleBlockFragment(1, 2, 3, 4, "Start");
  const end = new TestEndFlexibleBlockFragment(5, 6, 7, 8, "End");
  const calls: Array<[string, Fragment]> = [];
  const visitor = recordingVisitor(calls);

  assert.ok(start instanceof FlexibleFragment);
  assert.ok(start instanceof StartFlexibleBlockFragment);
  assert.ok(end instanceof FlexibleFragment);
  assert.ok(end instanceof StartFlexibleBlockFragment);
  assert.ok(end instanceof EndFlexibleBlockFragment);

  assert.equal(
    start.toString(),
    "{minimal-line-count=1, maximal-line-count=3, initial-line-count=2, line-count=2, weight=4, label='Start'}",
  );
  assert.equal(
    end.toString(),
    "{minimal-line-count=5, maximal-line-count=7, initial-line-count=6, line-count=6, weight=8, label='End'}",
  );

  start.accept(visitor);
  end.accept(visitor);

  assert.deepEqual(calls, [
    ["StartFlexibleBlockFragment", start],
    ["EndFlexibleBlockFragment", end],
  ]);
});

test("flexible block fragment bases fail only at null visitor dereference", () => {
  const start = new TestStartFlexibleBlockFragment(0, 0, 0, 0, null);
  const end = new TestEndFlexibleBlockFragment(0, 0, 0, 0, null);

  assert.throws(
    () => start.accept(null as unknown as FragmentVisitor),
    TypeError,
  );
  assert.throws(
    () => end.accept(null as unknown as FragmentVisitor),
    TypeError,
  );
});
