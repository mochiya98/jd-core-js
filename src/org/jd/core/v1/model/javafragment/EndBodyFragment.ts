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
import type { StartBodyFragment } from "./StartBodyFragment.ts";

interface PackageVisibleStartBodyFragment {
  setEndBodyFragment(end: EndBodyFragment): void;
}

export class EndBodyFragment
  extends EndFlexibleBlockFragment
  implements JavaFragment
{
  protected readonly start: StartBodyFragment;

  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
    start: StartBodyFragment,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);
    this.start = start;
    (start as unknown as PackageVisibleStartBodyFragment).setEndBodyFragment(this);
  }

  public setLineCount(lineCount: number): void {
    this.lineCount = lineCount | 0;
  }

  public getStartBodyFragment(): StartBodyFragment {
    return this.start;
  }

  public override incLineCount(force: boolean): boolean {
    if (this.lineCount < this.maximalLineCount) {
      this.lineCount = (this.lineCount + 1) | 0;

      if (
        !force &&
        this.lineCount === 1 &&
        this.start.getLineCount() === 0
      ) {
        this.start.setLineCount(this.lineCount);
      }

      return true;
    }

    return false;
  }

  public override decLineCount(force: boolean): boolean {
    if (this.lineCount > this.minimalLineCount) {
      this.lineCount = (this.lineCount - 1) | 0;

      if (!force && this.lineCount === 0) {
        this.start.setLineCount(this.lineCount);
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
    if ("visitEndBodyFragment" in visitor) {
      visitor.visitEndBodyFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
