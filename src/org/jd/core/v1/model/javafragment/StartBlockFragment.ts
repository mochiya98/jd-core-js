/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import { StartFlexibleBlockFragment } from "../fragment/StartFlexibleBlockFragment.ts";
import type { EndBlockFragment } from "./EndBlockFragment.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";

export class StartBlockFragment
  extends StartFlexibleBlockFragment
  implements JavaFragment
{
  protected end: EndBlockFragment | null = null;

  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
  ) {
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);
  }

  public getEndArrayInitializerBlockFragment(): EndBlockFragment | null {
    return this.end;
  }

  public setEndArrayInitializerBlockFragment(end: EndBlockFragment): void {
    this.end = end;
  }

  public setLineCount(lineCount: number): void {
    this.lineCount = lineCount | 0;
  }

  public override incLineCount(force: boolean): boolean {
    if (this.lineCount < this.maximalLineCount) {
      this.lineCount = (this.lineCount + 1) | 0;

      if (!force) {
        if (this.lineCount === 1 && this.end!.getLineCount() === 0) {
          this.end!.setLineCount(this.lineCount);
        }
      }

      return true;
    }

    return false;
  }

  public override decLineCount(force: boolean): boolean {
    if (this.lineCount > this.minimalLineCount) {
      this.lineCount = (this.lineCount - 1) | 0;

      if (!force && this.lineCount === 1) {
        this.end!.setLineCount(this.lineCount);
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
    if ("visitStartBlockFragment" in visitor) {
      visitor.visitStartBlockFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
