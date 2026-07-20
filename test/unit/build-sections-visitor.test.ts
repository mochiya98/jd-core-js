import assert from "node:assert/strict";
import test from "node:test";

import { EndFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndFlexibleBlockFragment.ts";
import { EndMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndMovableBlockFragment.ts";
import { FixedFragment } from "../../src/org/jd/core/v1/model/fragment/FixedFragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import { SpacerBetweenMovableBlocksFragment } from "../../src/org/jd/core/v1/model/fragment/SpacerBetweenMovableBlocksFragment.ts";
import { StartFlexibleBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartFlexibleBlockFragment.ts";
import { StartMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartMovableBlockFragment.ts";
import { Section } from "../../src/org/jd/core/v1/service/layouter/model/Section.ts";
import { BuildSectionsVisitor } from "../../src/org/jd/core/v1/service/layouter/visitor/BuildSectionsVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class TestFixedFragment extends FixedFragment {}
class TestFlexibleFragment extends FlexibleFragment {}

class TestStartFlexibleBlockFragment extends StartFlexibleBlockFragment {
  public constructor(label: string) {
    super(0, 0, 1, 1, label);
  }
}

class TestEndFlexibleBlockFragment extends EndFlexibleBlockFragment {
  public constructor(label: string) {
    super(0, 0, 1, 1, label);
  }
}

class ExposedBuildSectionsVisitor extends BuildSectionsVisitor {
  public getCurrentFlexibleFragments(): DefaultList<FlexibleFragment> {
    return this.flexibleFragments;
  }

  public getPreviousSection(): Section | null {
    return this.previousSection;
  }

  public getRawSections(): DefaultList<Section> {
    return this.sections;
  }

  public replaceSections(sections: DefaultList<Section>): void {
    this.sections = sections;
  }
}

class ThrowingSectionList extends DefaultList<Section> {
  public override add(element: Section): boolean;
  public override add(index: number, element: Section): void;
  public override add(_indexOrElement: number | Section, _element?: Section): boolean | void {
    throw new Error("add failed");
  }
}

test("BuildSectionsVisitor preserves fragment order and creates exact fixed boundaries", () => {
  const visitor = new BuildSectionsVisitor();
  const regular = new TestFlexibleFragment(0, 1, 2, 1, "regular");
  const startFlexible = new TestStartFlexibleBlockFragment("start-flexible");
  const endFlexible = new TestEndFlexibleBlockFragment("end-flexible");
  const startMovable = new StartMovableBlockFragment(2);
  const endMovable = new EndMovableBlockFragment();
  const spacer = new SpacerBetweenMovableBlocksFragment(0, 1, 2, 1, "spacer");
  const secondRegular = new TestFlexibleFragment(0, 0, 1, 1, "second");
  const trailing = new TestFlexibleFragment(0, 0, 1, 1, "trailing");
  const firstFixed = new TestFixedFragment(10, 12);
  const secondFixed = new TestFixedFragment(20, 22);

  regular.accept(visitor);
  startFlexible.accept(visitor);
  endFlexible.accept(visitor);
  startMovable.accept(visitor);
  endMovable.accept(visitor);
  spacer.accept(visitor);
  firstFixed.accept(visitor);
  secondRegular.accept(visitor);
  secondFixed.accept(visitor);
  trailing.accept(visitor);

  const sections = visitor.getSections();
  const first = sections.get(0);
  const second = sections.get(1);
  const terminal = sections.get(2);

  assert.deepEqual(first.getFlexibleFragments().toArray(), [
    regular,
    startFlexible,
    endFlexible,
    startMovable,
    endMovable,
    spacer,
  ]);
  assert.equal(first.getFixedFragment(), firstFixed);
  assert.equal(first.getPreviousSection(), null);
  assert.equal(first.getNextSection(), second);

  assert.deepEqual(second.getFlexibleFragments().toArray(), [secondRegular]);
  assert.equal(second.getFixedFragment(), secondFixed);
  assert.equal(second.getPreviousSection(), first);
  assert.equal(second.getNextSection(), terminal);

  assert.deepEqual(terminal.getFlexibleFragments().toArray(), [trailing]);
  assert.equal(terminal.getFixedFragment(), null);
  assert.equal(terminal.getPreviousSection(), second);
  assert.equal(terminal.getNextSection(), null);
});

test("BuildSectionsVisitor getSections appends terminals without resetting shared state", () => {
  const visitor = new BuildSectionsVisitor();
  const firstFlexible = new TestFlexibleFragment(0, 0, 1, 1, "first");
  const laterFlexible = new TestFlexibleFragment(0, 0, 1, 1, "later");
  const fixed = new TestFixedFragment(4, 6);

  firstFlexible.accept(visitor);
  fixed.accept(visitor);

  const firstResult = visitor.getSections();
  const fixedSection = firstResult.get(0);
  const firstTerminal = firstResult.get(1);

  laterFlexible.accept(visitor);
  assert.deepEqual(firstTerminal.getFlexibleFragments().toArray(), [laterFlexible]);

  const secondResult = visitor.getSections();
  const secondTerminal = secondResult.get(2);

  assert.equal(secondResult, firstResult);
  assert.equal(secondResult.size(), 3);
  assert.equal(
    firstTerminal.getFlexibleFragments(),
    secondTerminal.getFlexibleFragments(),
  );
  assert.equal(fixedSection.getNextSection(), secondTerminal);
  assert.equal(firstTerminal.getPreviousSection(), fixedSection);
  assert.equal(firstTerminal.getNextSection(), null);
});

test("BuildSectionsVisitor keeps assertion-disabled empty and null values", () => {
  const emptyVisitor = new BuildSectionsVisitor();
  const emptySections = emptyVisitor.getSections();

  assert.equal(emptySections.size(), 1);
  assert.equal(emptySections.get(0).getFlexibleFragments().size(), 0);
  assert.equal(emptySections.get(0).getFixedFragment(), null);

  const nullFlexibleVisitor = new BuildSectionsVisitor();
  nullFlexibleVisitor.visitFlexibleFragment(
    null as unknown as FlexibleFragment,
  );
  assert.equal(
    nullFlexibleVisitor.getSections().get(0).getFlexibleFragments().get(0),
    null,
  );

  const nullFixedVisitor = new ExposedBuildSectionsVisitor();
  nullFixedVisitor.visitFixedFragment(null as unknown as FixedFragment);
  const nullFixedSection = nullFixedVisitor.getRawSections().get(0);

  assert.equal(nullFixedVisitor.getPreviousSection(), nullFixedSection);
  assert.equal(nullFixedSection.getFixedFragment(), null);
  assert.throws(() => nullFixedVisitor.getSections(), TypeError);
  assert.notEqual(nullFixedSection.getNextSection(), null);
  assert.equal(nullFixedVisitor.getRawSections().size(), 1);
});

test("BuildSectionsVisitor preserves assignment and reset timing when section insertion fails", () => {
  const visitor = new ExposedBuildSectionsVisitor();
  const flexible = new TestFlexibleFragment(0, 0, 1, 1, "before");
  const later = new TestFlexibleFragment(0, 0, 1, 1, "after");
  const currentFragments = visitor.getCurrentFlexibleFragments();
  const fixed = new TestFixedFragment(3, 5);

  visitor.replaceSections(new ThrowingSectionList());
  visitor.visitFlexibleFragment(flexible);

  assert.throws(() => visitor.visitFixedFragment(fixed), /add failed/);

  const assignedSection = visitor.getPreviousSection();
  assert.notEqual(assignedSection, null);
  assert.equal(assignedSection?.getFlexibleFragments(), currentFragments);
  assert.equal(visitor.getCurrentFlexibleFragments(), currentFragments);

  visitor.visitFlexibleFragment(later);
  assert.deepEqual(currentFragments.toArray(), [flexible, later]);
});
