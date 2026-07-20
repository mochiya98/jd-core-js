import assert from "node:assert/strict";
import test from "node:test";

import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import { SpacerBetweenMovableBlocksFragment } from "../../src/org/jd/core/v1/model/fragment/SpacerBetweenMovableBlocksFragment.ts";
import { EndMovableJavaBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndMovableJavaBlockFragment.ts";
import { StartMovableJavaBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartMovableJavaBlockFragment.ts";
import { UpdateSpacerBetweenMovableBlocksVisitor } from "../../src/org/jd/core/v1/service/layouter/visitor/UpdateSpacerBetweenMovableBlocksVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

test("updates spacers between nested movable blocks like the upstream test", () => {
  const visitor = new UpdateSpacerBetweenMovableBlocksVisitor();
  const fragments = new DefaultList<FlexibleFragment>();
  const spacers: SpacerBetweenMovableBlocksFragment[] = [];
  const startType = StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK;
  const startField = StartMovableJavaBlockFragment.START_MOVABLE_FIELD_BLOCK;
  const startMethod = StartMovableJavaBlockFragment.START_MOVABLE_METHOD_BLOCK;
  const end = EndMovableJavaBlockFragment.END_MOVABLE_BLOCK;

  const addSpacer = (label: string): SpacerBetweenMovableBlocksFragment => {
    const spacer = new SpacerBetweenMovableBlocksFragment(
      0,
      2,
      0x7fff_ffff,
      7,
      label,
    );
    spacers.push(spacer);
    fragments.add(spacer);
    return spacer;
  };

  fragments.add(startType);
  fragments.add(startField);
  fragments.add(end);
  addSpacer("Spacer 1");
  fragments.add(startField);
  fragments.add(end);
  addSpacer("Spacer 2");
  fragments.add(startMethod);
  fragments.add(end);
  addSpacer("Spacer 3");
  fragments.add(startField);
  fragments.add(end);
  addSpacer("Spacer 4");
  fragments.add(startType);
  fragments.add(startField);
  fragments.add(end);
  addSpacer("Spacer 5");
  fragments.add(startField);
  fragments.add(end);
  addSpacer("Spacer 6");
  fragments.add(startMethod);
  fragments.add(end);
  fragments.add(end);
  addSpacer("Spacer 7");
  fragments.add(startMethod);
  fragments.add(end);
  fragments.add(end);

  visitor.reset();
  for (const fragment of fragments as Iterable<Fragment>) {
    fragment.accept(visitor);
  }

  assert.deepEqual(
    spacers.map((spacer) => spacer.getInitialLineCount()),
    [1, 2, 2, 2, 1, 2, 2],
  );
});
