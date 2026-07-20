import assert from "node:assert/strict";
import test from "node:test";

import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import { FixedFragment } from "../../src/org/jd/core/v1/model/fragment/FixedFragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import { SpacerBetweenMovableBlocksFragment } from "../../src/org/jd/core/v1/model/fragment/SpacerBetweenMovableBlocksFragment.ts";
import { StartMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartMovableBlockFragment.ts";
import { LayoutFragmentProcessor } from "../../src/org/jd/core/v1/service/layouter/LayoutFragmentProcessor.ts";
import { Section } from "../../src/org/jd/core/v1/service/layouter/model/Section.ts";
import type { VisitorsHolder } from "../../src/org/jd/core/v1/service/layouter/util/VisitorsHolder.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class TestFixedFragment extends FixedFragment {}
class TestFlexibleFragment extends FlexibleFragment {}

class ExposedLayoutFragmentProcessor extends LayoutFragmentProcessor {
  public layout(fragments: DefaultList<Fragment>): void {
    this.layoutFragments(fragments);
  }

  public layoutPreparedSections(
    sections: DefaultList<Section>,
    fragments: DefaultList<Fragment>,
  ): void {
    this.layoutSections(sections, fragments);
  }
}

class RecordingFlexibleFragment extends FlexibleFragment {
  private readonly name: string;
  private readonly events: string[];

  public constructor(name: string, events: string[]) {
    super(0, 0, 0, 0, name);
    this.name = name;
    this.events = events;
  }

  public override accept(visitor: FragmentVisitor): void {
    this.events.push(`accept:${this.name}`);
    super.accept(visitor);
  }
}

class RecordingFixedFragment extends FixedFragment {
  private readonly name: string;
  private readonly events: string[];

  public constructor(name: string, events: string[]) {
    super(1, 1);
    this.name = name;
    this.events = events;
  }

  public override accept(visitor: FragmentVisitor): void {
    this.events.push(`accept:${this.name}`);
    super.accept(visitor);
  }
}

class RecordingStartMovableBlockFragment extends StartMovableBlockFragment {
  private readonly name: string;
  private readonly events: string[];

  public constructor(name: string, events: string[]) {
    super(2);
    this.name = name;
    this.events = events;
  }

  public override accept(visitor: FragmentVisitor): void {
    this.events.push(`accept:${this.name}`);
    super.accept(visitor);
  }
}

class RecordingSpacerBetweenMovableBlocksFragment extends SpacerBetweenMovableBlocksFragment {
  private readonly name: string;
  private readonly events: string[];

  public constructor(name: string, events: string[]) {
    super(0, 0, 2, 0, name);
    this.name = name;
    this.events = events;
  }

  public override accept(visitor: FragmentVisitor): void {
    this.events.push(`accept:${this.name}`);
    super.accept(visitor);
  }
}

interface SectionScript {
  readonly layout: (name: string, force: boolean) => boolean;
  readonly updateRate: (name: string) => number;
  readonly release: (name: string, holder: VisitorsHolder) => boolean;
}

class ScriptedSection extends Section {
  private currentRate = 0;
  private readonly name: string;
  private readonly script: SectionScript;

  public constructor(
    name: string,
    flexibleFragments: DefaultList<FlexibleFragment>,
    fixedFragment: FixedFragment | null,
    script: SectionScript,
  ) {
    super(flexibleFragments, fixedFragment, null);
    this.name = name;
    this.script = script;
  }

  public override layout(force: boolean): boolean {
    return this.script.layout(this.name, force);
  }

  public override updateRate(): void {
    this.currentRate = this.script.updateRate(this.name) | 0;
  }

  public override getRate(): number {
    return this.currentRate;
  }

  public override releaseConstraints(holder: VisitorsHolder): boolean {
    return this.script.release(this.name, holder);
  }
}

function repeatPattern(pattern: readonly string[], count: number): string[] {
  return Array.from({ length: count }, () => pattern).flat();
}

test("LayoutFragmentProcessor rebuilds fragments after forced layout", () => {
  const flexible = new TestFlexibleFragment(0, 0, 2, 0, "flexible");
  const fixed = new TestFixedFragment(3, 3);
  const trailing = new TestFlexibleFragment(1, 1, 1, 0, "trailing");
  const fragments = new DefaultList<Fragment>(flexible, fixed, trailing);

  new ExposedLayoutFragmentProcessor().layout(fragments);

  assert.equal(flexible.getLineCount(), 2);
  assert.deepEqual(fragments.toArray(), [flexible, fixed, trailing]);
});

test("LayoutFragmentProcessor preserves bounded loop order and first-maximum release selection", () => {
  const events: string[] = [];
  let ratePass = 0;

  const script: SectionScript = {
    layout(name, force) {
      events.push(`${force ? "force" : "layout"}:${name}`);
      return !force;
    },
    updateRate(name) {
      if (name === "A") {
        ratePass++;
      }
      events.push(`rate:${name}`);
      return name === "terminal" ? 1 : 100 - ratePass;
    },
    release(name) {
      events.push(`release:${name}`);
      return true;
    },
  };

  const start = new RecordingStartMovableBlockFragment("start", events);
  const spacer = new RecordingSpacerBetweenMovableBlocksFragment(
    "spacer",
    events,
  );
  const fixedA = new RecordingFixedFragment("fixedA", events);
  const flexibleB = new RecordingFlexibleFragment("flexibleB", events);
  const fixedB = new RecordingFixedFragment("fixedB", events);
  const trailing = new RecordingFlexibleFragment("trailing", events);

  const sectionA = new ScriptedSection(
    "A",
    new DefaultList<FlexibleFragment>(start, spacer),
    fixedA,
    script,
  );
  const sectionB = new ScriptedSection(
    "B",
    new DefaultList<FlexibleFragment>(flexibleB),
    fixedB,
    script,
  );
  const terminal = new ScriptedSection(
    "terminal",
    new DefaultList<FlexibleFragment>(trailing),
    null,
    script,
  );
  const sections = new DefaultList<Section>(sectionA, sectionB, terminal);
  const fragments = new DefaultList<Fragment>(trailing);

  new ExposedLayoutFragmentProcessor().layoutPreparedSections(
    sections,
    fragments,
  );

  const expectedOuterPass: string[] = [
    "accept:start",
    "accept:spacer",
    "accept:fixedA",
    "accept:flexibleB",
    "accept:fixedB",
    "accept:trailing",
    ...repeatPattern(["layout:A", "layout:B", "layout:terminal"], 10),
    "rate:A",
    "rate:B",
    "rate:terminal",
    "release:A",
  ];

  assert.deepEqual(events, [
    ...repeatPattern(expectedOuterPass, 6),
    "force:A",
    "force:B",
    "force:terminal",
  ]);
  assert.equal(ratePass, 6);
  assert.equal(spacer.getInitialLineCount(), 0);
  assert.deepEqual(fragments.toArray(), [
    start,
    spacer,
    fixedA,
    flexibleB,
    fixedB,
    trailing,
  ]);
});

test("LayoutFragmentProcessor uses signed rate sums and requires strict decrease", () => {
  const events: string[] = [];
  let ratePass = 0;

  const script: SectionScript = {
    layout(name, force) {
      events.push(`${force ? "force" : "layout"}:${name}`);
      return false;
    },
    updateRate(name) {
      if (name === "A") {
        ratePass++;
      }
      events.push(`rate:${name}`);
      if (name === "A") {
        return 0x7fff_ffff;
      }
      return ratePass === 1 ? 1 : 0;
    },
    release(name) {
      events.push(`release:${name}`);
      return true;
    },
  };

  const flexibleA = new RecordingFlexibleFragment("flexibleA", events);
  const fixedA = new RecordingFixedFragment("fixedA", events);
  const trailing = new RecordingFlexibleFragment("trailing", events);
  const sectionA = new ScriptedSection(
    "A",
    new DefaultList<FlexibleFragment>(flexibleA),
    fixedA,
    script,
  );
  const terminal = new ScriptedSection(
    "terminal",
    new DefaultList<FlexibleFragment>(trailing),
    null,
    script,
  );
  const fragments = new DefaultList<Fragment>();

  new ExposedLayoutFragmentProcessor().layoutPreparedSections(
    new DefaultList<Section>(sectionA, terminal),
    fragments,
  );

  assert.deepEqual(events, [
    "accept:flexibleA",
    "accept:fixedA",
    "accept:trailing",
    "layout:A",
    "layout:terminal",
    "rate:A",
    "rate:terminal",
    "release:A",
    "accept:flexibleA",
    "accept:fixedA",
    "accept:trailing",
    "layout:A",
    "layout:terminal",
    "rate:A",
    "rate:terminal",
    "force:A",
    "force:terminal",
  ]);
  assert.equal(ratePass, 2);
});

test("LayoutFragmentProcessor caps outer constraint-release attempts at twenty", () => {
  const events: string[] = [];
  let ratePass = 0;

  const script: SectionScript = {
    layout(name, force) {
      events.push(`${force ? "force" : "layout"}:${name}`);
      return false;
    },
    updateRate(name) {
      if (name === "S0") {
        ratePass++;
      }
      events.push(`rate:${name}`);
      return name === "S0" ? 1000 - ratePass : 1;
    },
    release(name) {
      events.push(`release:${name}`);
      return true;
    },
  };

  const sections: Section[] = [];
  const expectedFragments: Fragment[] = [];

  for (let index = 0; index < 10; index++) {
    const flexible = new RecordingFlexibleFragment(`flexible${index}`, events);
    const fixed = new RecordingFixedFragment(`fixed${index}`, events);
    sections.push(
      new ScriptedSection(
        `S${index}`,
        new DefaultList<FlexibleFragment>(flexible),
        fixed,
        script,
      ),
    );
    expectedFragments.push(flexible, fixed);
  }

  const trailing = new RecordingFlexibleFragment("trailing", events);
  sections.push(
    new ScriptedSection(
      "terminal",
      new DefaultList<FlexibleFragment>(trailing),
      null,
      script,
    ),
  );
  expectedFragments.push(trailing);

  const fragments = new DefaultList<Fragment>();
  new ExposedLayoutFragmentProcessor().layoutPreparedSections(
    new DefaultList<Section>(sections),
    fragments,
  );

  assert.equal(ratePass, 20);
  assert.equal(events.filter((event) => event === "release:S0").length, 20);
  assert.equal(events.filter((event) => event.startsWith("release:")).length, 20);
  assert.equal(events.filter((event) => event.startsWith("layout:")).length, 220);
  assert.deepEqual(
    events.slice(-11),
    Array.from({ length: 10 }, (_, index) => `force:S${index}`).concat(
      "force:terminal",
    ),
  );
  assert.deepEqual(fragments.toArray(), expectedFragments);
});
