/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import { SpacerBetweenMovableBlocksFragment } from "../fragment/SpacerBetweenMovableBlocksFragment.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";

export class SpacerBetweenMembersFragment
  extends SpacerBetweenMovableBlocksFragment
  implements JavaFragment
{
  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitSpacerBetweenMembersFragment" in visitor) {
      visitor.visitSpacerBetweenMembersFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
