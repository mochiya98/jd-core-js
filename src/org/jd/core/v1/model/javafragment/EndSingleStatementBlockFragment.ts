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
import type { StartSingleStatementBlockFragment } from "./StartSingleStatementBlockFragment.ts";

export class EndSingleStatementBlockFragment
  extends EndFlexibleBlockFragment
  implements JavaFragment
{
  protected readonly start: StartSingleStatementBlockFragment;

  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
    start: StartSingleStatementBlockFragment,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);
    this.start = start;
    start.setEndSingleStatementBlockFragment(this);
  }

  public setLineCount(lineCount: number): void {
    this.lineCount = lineCount | 0;
  }

  public getStartSingleStatementBlockFragment(): StartSingleStatementBlockFragment {
    return this.start;
  }

  public override incLineCount(force: boolean): boolean {
    if (this.lineCount < this.maximalLineCount) {
      this.lineCount = (this.lineCount + 1) | 0;

      if (!force && this.start.getLineCount() === 0) {
        this.start.setLineCount(1);
      }

      return true;
    }

    return false;
  }

  public override decLineCount(force: boolean): boolean {
    if (this.lineCount > this.minimalLineCount) {
      this.lineCount = (this.lineCount - 1) | 0;

      if (!force && this.lineCount === 0) {
        this.start.setLineCount(0);
      }

      return true;
    }

    return false;
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitEndSingleStatementBlockFragment" in visitor) {
      visitor.visitEndSingleStatementBlockFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
