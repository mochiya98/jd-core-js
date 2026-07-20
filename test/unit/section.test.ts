import assert from "node:assert/strict";
import test from "node:test";

import { FixedFragment } from "../../src/org/jd/core/v1/model/fragment/FixedFragment.ts";
import { EndMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndMovableBlockFragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import { StartMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartMovableBlockFragment.ts";
import { Section } from "../../src/org/jd/core/v1/service/layouter/model/Section.ts";
import { VisitorsHolder } from "../../src/org/jd/core/v1/service/layouter/util/VisitorsHolder.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class TestFixedFragment extends FixedFragment {}
class TestFlexibleFragment extends FlexibleFragment {}

class ExposedSection extends Section {
  public getTargetLineCount(): number {
    return this.targetLineCount;
  }

  public getLastLineCount(): number {
    return this.lastLineCount;
  }

  public getDelta(): number {
    return this.delta;
  }

  public setRate(rate: number): void {
    this.rate = rate | 0;
  }
}

class ObservedFlexibleFragment extends FlexibleFragment {
  public readonly calls: string[] = [];
  private readonly observedInitialLineCount: number;
  private readonly observedLineCount: number;

  public constructor(
    observedInitialLineCount: number,
    observedLineCount: number,
  ) {
    super(0, 0, 0, 0, null);
    this.observedInitialLineCount = observedInitialLineCount;
    this.observedLineCount = observedLineCount;
  }

  public override getInitialLineCount(): number {
    this.calls.push("initial");
    return this.observedInitialLineCount;
  }

  public override getLineCount(): number {
    this.calls.push("line");
    return this.observedLineCount;
  }
}

test("Section retains fragment identity, links neighbors, and computes signed target constraints", () => {
  const firstFragments = new DefaultList<FlexibleFragment>(
    new TestFlexibleFragment(0, 0, 1, 1, "first"),
  );
  const firstFixed = new TestFixedFragment(5, 0x7fff_ffff);
  const first = new ExposedSection(firstFragments, firstFixed, null);

  assert.equal(first.getFlexibleFragments(), firstFragments);
  assert.equal(first.getFixedFragment(), firstFixed);
  assert.equal(first.getPreviousSection(), null);
  assert.equal(first.getNextSection(), null);
  assert.equal(first.getTargetLineCount(), 4);
  assert.equal(first.getRate(), 0);
  assert.equal(first.getLastLineCount(), -1);
  assert.equal(first.getDelta(), 0);

  const secondFragments = new DefaultList<FlexibleFragment>(
    new TestFlexibleFragment(0, 0, 1, 1, "second"),
  );
  const secondFixed = new TestFixedFragment(-0x8000_0000, 10);
  const second = new ExposedSection(secondFragments, secondFixed, first);

  assert.equal(first.getNextSection(), second);
  assert.equal(second.getPreviousSection(), first);
  assert.equal(second.getTargetLineCount(), 1);

  secondFragments.add(new TestFlexibleFragment(0, 0, 1, 1, "added"));
  assert.equal(second.getFlexibleFragments().size(), 2);
});

test("Section keeps assertion-disabled empty and null fragment inputs and terminal constraints", () => {
  const empty = new DefaultList<FlexibleFragment>();
  const terminal = new ExposedSection(empty, null, null);

  assert.equal(terminal.getFlexibleFragments(), empty);
  assert.equal(terminal.getFixedFragment(), null);
  assert.equal(terminal.getTargetLineCount(), 0);
  assert.equal(
    terminal.toString(),
    "Section{flexibleFragments.size=0, fixedFragment.firstLineNumber=undefined, rate=0}",
  );

  const nullFragments = new ExposedSection(
    null as unknown as DefaultList<FlexibleFragment>,
    null,
    null,
  );
  assert.equal(
    nullFragments.getFlexibleFragments(),
    null as unknown as DefaultList<FlexibleFragment>,
  );
  assert.throws(() => nullFragments.updateRate(), TypeError);
  assert.throws(() => nullFragments.toString(), TypeError);
});

test("Section updateRate repeats Java getter evaluation and preserves signed int overflow", () => {
  const compactedOverflow = new ObservedFlexibleFragment(0x7fff_ffff, -1);
  const compactedOne = new ObservedFlexibleFragment(1, 0);
  const expanded = new ObservedFlexibleFragment(0, 1);
  const section = new ExposedSection(
    new DefaultList<FlexibleFragment>(
      compactedOverflow,
      compactedOne,
      expanded,
    ),
    null,
    null,
  );

  section.updateRate();

  assert.equal(section.getRate(), -0x7fff_ffff);
  assert.deepEqual(compactedOverflow.calls, ["initial", "line", "initial", "line"]);
  assert.deepEqual(compactedOne.calls, ["initial", "line", "initial", "line"]);
  assert.deepEqual(expanded.calls, ["initial", "line"]);
});

test("Section updateRate resets prior rate and toString reflects current state", () => {
  const compacted = new TestFlexibleFragment(0, 2, 3, 1, null);
  const expanded = new TestFlexibleFragment(0, 1, 3, 1, null);
  const fragments = new DefaultList<FlexibleFragment>(compacted, expanded);
  const fixed = new TestFixedFragment(12, 15);
  const section = new ExposedSection(fragments, fixed, null);

  compacted.decLineCount(false);
  compacted.decLineCount(false);
  expanded.incLineCount(false);
  section.updateRate();

  assert.equal(section.getRate(), 2);
  assert.equal(
    section.toString(),
    "Section{flexibleFragments.size=2, fixedFragment.firstLineNumber=12, rate=2}",
  );

  compacted.resetLineCount();
  section.updateRate();
  assert.equal(section.getRate(), 0);
});


test("Section releaseConstraints moves a trailing movable range into the next section", () => {
  const movedStart = new StartMovableBlockFragment(1);
  const movedEnd = new EndMovableBlockFragment();
  const movedSeparator = new TestFlexibleFragment(0, 2, 3, 1, "moved");
  const retainedStart = new StartMovableBlockFragment(1);
  const currentFragments = new DefaultList<FlexibleFragment>(
    movedStart,
    movedEnd,
    movedSeparator,
    retainedStart,
  );
  const current = new ExposedSection(
    currentFragments,
    new TestFixedFragment(2, 2),
    null,
  );
  const nextEnd = new EndMovableBlockFragment();
  const nextFragments = new DefaultList<FlexibleFragment>(nextEnd);
  const next = new ExposedSection(nextFragments, null, current);

  movedSeparator.decLineCount(false);

  assert.equal(current.releaseConstraints(new VisitorsHolder()), true);
  assert.deepEqual(currentFragments.toArray(), [retainedStart]);
  assert.deepEqual(nextFragments.toArray(), [
    nextEnd,
    movedSeparator,
    movedStart,
    movedEnd,
  ]);
  assert.equal(movedSeparator.getLineCount(), 2);
  assert.equal(current.getNextSection(), next);
});


test("Section releaseConstraints moves a leading movable range into the previous section", () => {
  const previousStart = new StartMovableBlockFragment(1);
  const previousFragments = new DefaultList<FlexibleFragment>(previousStart);
  const previous = new ExposedSection(
    previousFragments,
    new TestFixedFragment(2, 2),
    null,
  );
  const incomingEnd = new EndMovableBlockFragment();
  const movedSeparator = new TestFlexibleFragment(0, 2, 3, 1, "moved");
  const movedStart = new StartMovableBlockFragment(1);
  const movedEnd = new EndMovableBlockFragment();
  const currentFragments = new DefaultList<FlexibleFragment>(
    incomingEnd,
    movedSeparator,
    movedStart,
    movedEnd,
  );
  const current = new ExposedSection(currentFragments, null, previous);

  movedSeparator.decLineCount(false);

  assert.equal(current.releaseConstraints(new VisitorsHolder()), true);
  assert.deepEqual(previousFragments.toArray(), [
    movedStart,
    movedEnd,
    movedSeparator,
    previousStart,
  ]);
  assert.deepEqual(currentFragments.toArray(), [incomingEnd]);
  assert.equal(movedSeparator.getLineCount(), 2);
});

test("Section releaseConstraints moves the leading range toward the higher-rate next side", () => {
  const previousStart = new StartMovableBlockFragment(1);
  const previousFragments = new DefaultList<FlexibleFragment>(previousStart);
  const previous = new ExposedSection(
    previousFragments,
    new TestFixedFragment(2, 2),
    null,
  );
  const headEnd = new EndMovableBlockFragment();
  const headSpacer = new TestFlexibleFragment(0, 2, 3, 1, "head");
  const middleStart = new StartMovableBlockFragment(1);
  const middleEnd = new EndMovableBlockFragment();
  const tailSpacer = new TestFlexibleFragment(0, 2, 3, 1, "tail");
  const tailStart = new StartMovableBlockFragment(1);
  const currentFragments = new DefaultList<FlexibleFragment>(
    headEnd,
    headSpacer,
    middleStart,
    middleEnd,
    tailSpacer,
    tailStart,
  );
  const current = new ExposedSection(
    currentFragments,
    new TestFixedFragment(4, 4),
    previous,
  );
  const nextEnd = new EndMovableBlockFragment();
  const nextFragments = new DefaultList<FlexibleFragment>(nextEnd);
  const next = new ExposedSection(nextFragments, null, current);

  previous.setRate(1);
  next.setRate(2);
  headSpacer.decLineCount(false);
  tailSpacer.decLineCount(false);

  assert.equal(current.releaseConstraints(new VisitorsHolder()), true);
  assert.deepEqual(previousFragments.toArray(), [
    middleStart,
    middleEnd,
    headSpacer,
    previousStart,
  ]);
  assert.deepEqual(currentFragments.toArray(), [
    headEnd,
    tailSpacer,
    tailStart,
  ]);
  assert.deepEqual(nextFragments.toArray(), [nextEnd]);
  assert.equal(headSpacer.getLineCount(), 2);
  assert.equal(tailSpacer.getLineCount(), 2);
});

test("Section releaseConstraints moves the trailing range toward the equal-or-lower-rate next side", () => {
  const previousStart = new StartMovableBlockFragment(1);
  const previousFragments = new DefaultList<FlexibleFragment>(previousStart);
  const previous = new ExposedSection(
    previousFragments,
    new TestFixedFragment(2, 2),
    null,
  );
  const headEnd = new EndMovableBlockFragment();
  const headSpacer = new TestFlexibleFragment(0, 2, 3, 1, "head");
  const middleStart = new StartMovableBlockFragment(1);
  const middleEnd = new EndMovableBlockFragment();
  const tailSpacer = new TestFlexibleFragment(0, 2, 3, 1, "tail");
  const tailStart = new StartMovableBlockFragment(1);
  const currentFragments = new DefaultList<FlexibleFragment>(
    headEnd,
    headSpacer,
    middleStart,
    middleEnd,
    tailSpacer,
    tailStart,
  );
  const current = new ExposedSection(
    currentFragments,
    new TestFixedFragment(4, 4),
    previous,
  );
  const nextEnd = new EndMovableBlockFragment();
  const nextFragments = new DefaultList<FlexibleFragment>(nextEnd);
  const next = new ExposedSection(nextFragments, null, current);

  previous.setRate(2);
  next.setRate(2);
  headSpacer.decLineCount(false);
  tailSpacer.decLineCount(false);

  assert.equal(current.releaseConstraints(new VisitorsHolder()), true);
  assert.deepEqual(previousFragments.toArray(), [previousStart]);
  assert.deepEqual(currentFragments.toArray(), [
    headEnd,
    headSpacer,
    tailStart,
  ]);
  assert.deepEqual(nextFragments.toArray(), [
    nextEnd,
    tailSpacer,
    middleStart,
    middleEnd,
  ]);
  assert.equal(headSpacer.getLineCount(), 2);
  assert.equal(tailSpacer.getLineCount(), 2);
});

test("Section releaseConstraints leaves unmatched fragments and line counts unchanged", () => {
  const fragment = new TestFlexibleFragment(0, 2, 3, 1, "plain");
  const fragments = new DefaultList<FlexibleFragment>(fragment);
  const section = new ExposedSection(fragments, null, null);

  fragment.decLineCount(false);

  assert.equal(section.releaseConstraints(new VisitorsHolder()), false);
  assert.deepEqual(fragments.toArray(), [fragment]);
  assert.equal(fragment.getLineCount(), 1);
});

test("Section releaseConstraints preserves source state before a missing previous-section failure", () => {
  const headEnd = new EndMovableBlockFragment();
  const headSpacer = new TestFlexibleFragment(0, 2, 3, 1, "head");
  const middleStart = new StartMovableBlockFragment(1);
  const middleEnd = new EndMovableBlockFragment();
  const tailSpacer = new TestFlexibleFragment(0, 2, 3, 1, "tail");
  const tailStart = new StartMovableBlockFragment(1);
  const currentFragments = new DefaultList<FlexibleFragment>(
    headEnd,
    headSpacer,
    middleStart,
    middleEnd,
    tailSpacer,
    tailStart,
  );
  const current = new ExposedSection(
    currentFragments,
    new TestFixedFragment(2, 2),
    null,
  );
  const nextEnd = new EndMovableBlockFragment();
  const nextFragments = new DefaultList<FlexibleFragment>(nextEnd);
  new ExposedSection(nextFragments, null, current);

  headSpacer.decLineCount(false);
  tailSpacer.decLineCount(false);

  assert.throws(() => current.releaseConstraints(new VisitorsHolder()), TypeError);
  assert.deepEqual(currentFragments.toArray(), [
    headEnd,
    headSpacer,
    middleStart,
    middleEnd,
    tailSpacer,
    tailStart,
  ]);
  assert.deepEqual(nextFragments.toArray(), [nextEnd]);
  assert.equal(headSpacer.getLineCount(), 1);
  assert.equal(tailSpacer.getLineCount(), 1);
});
