import assert from "node:assert/strict";
import test from "node:test";

import { FixedFragment } from "../../src/org/jd/core/v1/model/fragment/FixedFragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import { Section } from "../../src/org/jd/core/v1/service/layouter/model/Section.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class TestFixedFragment extends FixedFragment {}

class ExposedSection extends Section {
  public getLastLineCount(): number {
    return this.lastLineCount;
  }

  public getDelta(): number {
    return this.delta;
  }
}

const events: string[] = [];

class RecordingFlexibleFragment extends FlexibleFragment {
  private readonly name: string;
  private readonly forceOnly: boolean;

  public constructor(
    name: string,
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    forceOnly = false,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, name);
    this.name = name;
    this.forceOnly = forceOnly;
  }

  public override incLineCount(force: boolean): boolean {
    events.push(`${this.name}+${force ? "T" : "F"}`);
    if (this.forceOnly && !force) {
      return false;
    }
    return super.incLineCount(force);
  }

  public override decLineCount(force: boolean): boolean {
    events.push(`${this.name}-${force ? "T" : "F"}`);
    if (this.forceOnly && !force) {
      return false;
    }
    return super.decLineCount(force);
  }
}

function takeEvents(): string[] {
  return events.splice(0);
}

test("Section layout skips terminal sections without touching their fragment list", () => {
  const section = new ExposedSection(
    null as unknown as DefaultList<FlexibleFragment>,
    null,
    null,
  );

  assert.equal(section.layout(false), false);
  assert.equal(section.layout(true), false);
  assert.equal(section.getLastLineCount(), -1);
  assert.equal(section.getDelta(), 0);
});

test("Section layout expands compacted fragments first by ascending weight and converges", () => {
  const compacted = new RecordingFlexibleFragment("A", 0, 2, 4, 2);
  const ordinary = new RecordingFlexibleFragment("B", 0, 1, 4, 1);
  const highWeight = new RecordingFlexibleFragment("C", 0, 0, 2, 25);
  compacted.decLineCount(false);
  takeEvents();
  const section = new ExposedSection(
    new DefaultList<FlexibleFragment>(compacted, ordinary, highWeight),
    new TestFixedFragment(11, 11),
    null,
  );

  assert.equal(section.layout(false), true);
  assert.deepEqual(
    [compacted.getLineCount(), ordinary.getLineCount(), highWeight.getLineCount()],
    [4, 4, 2],
  );
  assert.equal(section.getLastLineCount(), 2);
  assert.equal(section.getDelta(), 0);
  assert.deepEqual(takeEvents(), [
    "A+F",
    "A+F",
    "A+F",
    "A+F",
    "B+F",
    "B+F",
    "B+F",
    "B+F",
    "A+F",
    "C+F",
    "C+F",
  ]);

  assert.equal(section.layout(false), false);
  assert.equal(section.getLastLineCount(), 10);
  assert.equal(section.layout(false), false);
  assert.deepEqual(takeEvents(), []);
});

test("Section layout compacts expanded fragments first by ascending weight", () => {
  const expanded = new RecordingFlexibleFragment("D", 0, 1, 3, 2);
  const ordinary = new RecordingFlexibleFragment("E", 0, 2, 2, 1);
  const highWeight = new RecordingFlexibleFragment("F", 0, 1, 1, 25);
  expanded.incLineCount(false);
  expanded.incLineCount(false);
  takeEvents();
  const section = new ExposedSection(
    new DefaultList<FlexibleFragment>(expanded, ordinary, highWeight),
    new TestFixedFragment(2, 2),
    null,
  );

  assert.equal(section.layout(false), true);
  assert.deepEqual(
    [expanded.getLineCount(), ordinary.getLineCount(), highWeight.getLineCount()],
    [0, 0, 1],
  );
  assert.equal(section.getLastLineCount(), 6);
  assert.equal(section.getDelta(), 0);
  assert.deepEqual(takeEvents(), [
    "D-F",
    "D-F",
    "D-F",
    "D-F",
    "E-F",
    "E-F",
  ]);
});

test("Section layout distributes a weight bucket in caller order until the delta converges", () => {
  const first = new RecordingFlexibleFragment("G", 0, 0, 2, 3);
  const second = new RecordingFlexibleFragment("H", 0, 0, 2, 3);
  const section = new ExposedSection(
    new DefaultList<FlexibleFragment>(first, second),
    new TestFixedFragment(4, 4),
    null,
  );

  assert.equal(section.layout(false), true);
  assert.deepEqual([first.getLineCount(), second.getLineCount()], [2, 1]);
  assert.deepEqual(takeEvents(), ["G+F", "H+F", "G+F"]);
});

test("Section layout caches unchanged failures but force retries and forwards force", () => {
  const fragment = new RecordingFlexibleFragment("I", 0, 0, 2, 4, true);
  const section = new ExposedSection(
    new DefaultList<FlexibleFragment>(fragment),
    new TestFixedFragment(3, 3),
    null,
  );

  assert.equal(section.layout(false), false);
  assert.equal(section.getLastLineCount(), 0);
  assert.equal(section.getDelta(), 2);
  assert.equal(section.layout(false), false);
  assert.equal(section.layout(true), true);
  assert.equal(fragment.getLineCount(), 2);
  assert.equal(section.layout(true), false);
  assert.equal(section.getLastLineCount(), 2);
  assert.equal(section.getDelta(), 0);
  assert.deepEqual(takeEvents(), ["I+F", "I+T", "I+T"]);
});

test("Section layout preserves signed Java int overflow in totals and deltas", () => {
  const max = new RecordingFlexibleFragment(
    "J",
    0x7fff_ffff,
    0x7fff_ffff,
    0x7fff_ffff,
    0,
  );
  const one = new RecordingFlexibleFragment("K", 1, 1, 1, 0);
  const section = new ExposedSection(
    new DefaultList<FlexibleFragment>(max, one),
    new TestFixedFragment(1, 1),
    null,
  );

  assert.equal(section.layout(false), false);
  assert.equal(section.getLastLineCount(), -0x8000_0000);
  assert.equal(section.getDelta(), -0x8000_0000);
  assert.deepEqual(takeEvents(), []);
});

test("Section layout fails at the Java weight-array access after storing layout state", () => {
  const fragment = new RecordingFlexibleFragment("L", 0, 0, 1, -1);
  const section = new ExposedSection(
    new DefaultList<FlexibleFragment>(fragment),
    new TestFixedFragment(2, 2),
    null,
  );

  assert.throws(
    () => section.layout(false),
    (error: unknown) => error instanceof Error && error.name === "ArrayIndexOutOfBoundsException",
  );
  assert.equal(section.getLastLineCount(), 0);
  assert.equal(section.getDelta(), 1);
  assert.equal(fragment.getLineCount(), 0);
  assert.deepEqual(takeEvents(), []);
});
