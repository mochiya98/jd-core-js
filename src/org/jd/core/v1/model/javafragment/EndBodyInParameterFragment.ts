/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import { EndBodyFragment } from "./EndBodyFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";
import type { StartBodyFragment } from "./StartBodyFragment.ts";

export class EndBodyInParameterFragment extends EndBodyFragment {
  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
    startBodyFragment: StartBodyFragment,
  ) {
    super(
      minimalLineCount,
      lineCount,
      maximalLineCount,
      weight,
      label,
      startBodyFragment,
    );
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
    if ("visitEndBodyInParameterFragment" in visitor) {
      visitor.visitEndBodyInParameterFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
