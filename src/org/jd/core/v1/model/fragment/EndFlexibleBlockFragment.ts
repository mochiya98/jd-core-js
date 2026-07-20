/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FragmentVisitor } from "./FragmentVisitor.ts";
import { StartFlexibleBlockFragment } from "./StartFlexibleBlockFragment.ts";

export abstract class EndFlexibleBlockFragment extends StartFlexibleBlockFragment {
  protected constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);
  }

  public override accept(visitor: FragmentVisitor): void {
    visitor.visitEndFlexibleBlockFragment(this);
  }
}
