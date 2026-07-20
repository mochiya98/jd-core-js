/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { EndFlexibleBlockFragment } from "../fragment/EndFlexibleBlockFragment.ts";
import type { FlexibleFragment } from "../fragment/FlexibleFragment.ts";
import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";
import type { StartStatementsBlockFragmentGroup } from "./StartStatementsBlockFragment.ts";

type MutableGroup = {
  add(fragment: FlexibleFragment): void;
};

export class EndStatementsBlockFragment
  extends EndFlexibleBlockFragment
  implements JavaFragment
{
  protected readonly group: StartStatementsBlockFragmentGroup;

  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
    group: StartStatementsBlockFragmentGroup,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);
    this.group = group;
    (group as unknown as MutableGroup).add(this);
  }

  public getGroup(): StartStatementsBlockFragmentGroup {
    return this.group;
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitEndStatementsBlockFragment" in visitor) {
      visitor.visitEndStatementsBlockFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
