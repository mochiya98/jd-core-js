/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";
import {
  StartStatementsBlockFragment,
  type StartStatementsBlockFragmentGroup,
} from "./StartStatementsBlockFragment.ts";

export class StartStatementsInfiniteWhileBlockFragment extends StartStatementsBlockFragment {
  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
  );
  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
    group: StartStatementsBlockFragmentGroup,
  );
  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
    group?: StartStatementsBlockFragmentGroup,
  ) {
    if (arguments.length === 5) {
      super(minimalLineCount, lineCount, maximalLineCount, weight, label);
    } else {
      super(
        minimalLineCount,
        lineCount,
        maximalLineCount,
        weight,
        label,
        group as StartStatementsBlockFragmentGroup,
      );
    }
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitStartStatementsInfiniteWhileBlockFragment" in visitor) {
      visitor.visitStartStatementsInfiniteWhileBlockFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
