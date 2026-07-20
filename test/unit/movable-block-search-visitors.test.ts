import assert from "node:assert/strict";
import test from "node:test";

import { EndFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndFlexibleBlockFragment.ts";
import { EndMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndMovableBlockFragment.ts";
import { FixedFragment } from "../../src/org/jd/core/v1/model/fragment/FixedFragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import { SpacerBetweenMovableBlocksFragment } from "../../src/org/jd/core/v1/model/fragment/SpacerBetweenMovableBlocksFragment.ts";
import { StartFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartFlexibleBlockFragment.ts";
import { StartMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartMovableBlockFragment.ts";
import { AbstractSearchMovableBlockFragmentVisitor } from "../../src/org/jd/core/v1/service/layouter/visitor/AbstractSearchMovableBlockFragmentVisitor.ts";
import { AbstractStoreMovableBlockFragmentIndexVisitorAbstract } from "../../src/org/jd/core/v1/service/layouter/visitor/AbstractStoreMovableBlockFragmentIndexVisitorAbstract.ts";
import { VisitorsHolder } from "../../src/org/jd/core/v1/service/layouter/util/VisitorsHolder.ts";

class TestFlexibleFragment extends FlexibleFragment {
  public constructor() { super(0, 0, 0, 0, null); }
}
class TestStartFlexibleBlockFragment extends StartFlexibleBlockFragment {
  public constructor() { super(0, 0, 0, 0, null); }
}
class TestEndFlexibleBlockFragment extends EndFlexibleBlockFragment {
  public constructor() { super(0, 0, 0, 0, null); }
}
class TestFixedFragment extends FixedFragment {
  public constructor() { super(0, 0); }
}

class SearchVisitor extends AbstractSearchMovableBlockFragmentVisitor {
  public seed(depth: number, index: number): void {
    this.depth = depth | 0;
    this.index = index | 0;
  }
}

class StoreVisitor extends AbstractStoreMovableBlockFragmentIndexVisitorAbstract {
  public record(): void { this.storeIndex(); }
  public seedIndex(index: number): void { this.index = index | 0; }
  public capacity(): number { return this.indexes.length; }
}

test("search and store visitor bases preserve reset, signed indexes, growth, and bounds", () => {
  const search = new SearchVisitor();
  assert.deepEqual([search.getDepth(), search.getIndex()], [0, 0]);
  search.reset();
  new TestFixedFragment().accept(search);
  assert.equal(search.getIndex(), 0);
  new TestFlexibleFragment().accept(search);
  new TestEndFlexibleBlockFragment().accept(search);
  new EndMovableBlockFragment().accept(search);
  new SpacerBetweenMovableBlocksFragment(0, 0, 0, 0, null).accept(search);
  new TestStartFlexibleBlockFragment().accept(search);
  new StartMovableBlockFragment(1).accept(search);
  assert.deepEqual([search.getDepth(), search.getIndex()], [1, 6]);
  search.resetIndex();
  assert.deepEqual([search.getDepth(), search.getIndex()], [1, 0]);
  search.seed(0x7fff_ffff, 0x7fff_ffff);
  search.visitStartMovableBlockFragment(new StartMovableBlockFragment(1));
  assert.equal(search.getIndex(), -0x8000_0000);

  const store = new StoreVisitor();
  assert.deepEqual([store.getSize(), store.isEnabled(), store.capacity()], [0, false, 10]);
  store.reset();
  for (let index = 0; index < 11; index++) {
    store.seedIndex(index);
    store.record();
  }
  assert.deepEqual([store.getSize(), store.capacity(), store.getIndex(0), store.getIndex(10)], [11, 20, 0, 10]);
  store.reset();
  assert.deepEqual([store.getSize(), store.isEnabled(), store.getIndex(0)], [0, true, 0]);
  assert.throws(() => store.getIndex(-1), (error) => error instanceof Error && error.name === "ArrayIndexOutOfBoundsException");
});

test("VisitorsHolder lazily retains four directional visitor identities and exact store indexes", () => {
  const holder = new VisitorsHolder();
  const forward = holder.getForwardSearchVisitor();
  const backward = holder.getBackwardSearchVisitor();
  assert.equal(holder.getForwardSearchVisitor(), forward);
  assert.equal(holder.getBackwardSearchVisitor(), backward);
  assert.notEqual(forward, backward);

  forward.reset();
  new StartMovableBlockFragment(1).accept(forward);
  new EndMovableBlockFragment().accept(forward);
  new EndMovableBlockFragment().accept(forward);
  assert.deepEqual([forward.getDepth(), forward.getIndex()], [0, 3]);

  backward.reset();
  new EndMovableBlockFragment().accept(backward);
  new StartMovableBlockFragment(1).accept(backward);
  new StartMovableBlockFragment(1).accept(backward);
  assert.deepEqual([backward.getDepth(), backward.getIndex()], [0, 3]);

  const backwardStore = holder.getBackwardSearchStartIndexesVisitor();
  backwardStore.reset();
  new StartMovableBlockFragment(1).accept(backwardStore);
  new EndMovableBlockFragment().accept(backwardStore);
  new StartMovableBlockFragment(1).accept(backwardStore);
  new StartMovableBlockFragment(1).accept(backwardStore);
  assert.deepEqual([backwardStore.getSize(), backwardStore.getIndex(0), backwardStore.isEnabled(), backwardStore.getIndex()], [2, 0, false, 3]);

  const forwardStore = holder.getForwardSearchEndIndexesVisitor();
  forwardStore.reset();
  new EndMovableBlockFragment().accept(forwardStore);
  new StartMovableBlockFragment(1).accept(forwardStore);
  new EndMovableBlockFragment().accept(forwardStore);
  new EndMovableBlockFragment().accept(forwardStore);
  assert.deepEqual([forwardStore.getSize(), forwardStore.getIndex(0), forwardStore.isEnabled(), forwardStore.getIndex()], [2, 0, false, 3]);
});
