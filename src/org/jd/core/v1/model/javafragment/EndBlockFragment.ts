/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { EndFlexibleBlockFragment } from "../fragment/EndFlexibleBlockFragment.ts";
import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";
import type { StartBlockFragment } from "./StartBlockFragment.ts";

export class EndBlockFragment
  extends EndFlexibleBlockFragment
  implements JavaFragment
{
  protected start: StartBlockFragment;

  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
    start: StartBlockFragment,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);
    this.start = start;
    start.setEndArrayInitializerBlockFragment(this);
  }

  public setLineCount(lineCount: number): void {
    this.lineCount = lineCount | 0;
  }

  public getStartArrayInitializerBlockFragment(): StartBlockFragment {
    return this.start;
  }

  public override incLineCount(_force: boolean): boolean {
    if (this.lineCount < this.maximalLineCount) {
      this.lineCount = (this.lineCount + 1) | 0;
      return true;
    }

    return false;
  }

  public override decLineCount(_force: boolean): boolean {
    if (this.lineCount > this.minimalLineCount) {
      this.lineCount = (this.lineCount - 1) | 0;
      return true;
    }

    return false;
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitEndBlockFragment" in visitor) {
      visitor.visitEndBlockFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
