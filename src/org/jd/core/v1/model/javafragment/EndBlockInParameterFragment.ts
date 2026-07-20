/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import { EndBlockFragment } from "./EndBlockFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";
import type { StartBlockFragment } from "./StartBlockFragment.ts";

export class EndBlockInParameterFragment extends EndBlockFragment {
  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
    start: StartBlockFragment,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label, start);
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitEndBlockInParameterFragment" in visitor) {
      visitor.visitEndBlockInParameterFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
