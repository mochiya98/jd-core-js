/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FlexibleFragment } from "../fragment/FlexibleFragment.ts";
import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import { StartFlexibleBlockFragment } from "../fragment/StartFlexibleBlockFragment.ts";
import { DefaultList } from "../../util/DefaultList.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";

const INTEGER_MAX_VALUE = 2_147_483_647;

type GroupConstructor = new (
  fragment: FlexibleFragment,
) => StartStatementsBlockFragmentGroup;

type MutableGroup = {
  add(fragment: FlexibleFragment): void;
};

export class StartStatementsBlockFragmentGroup {
  protected readonly fragments = new DefaultList<FlexibleFragment>();
  protected minimalLineCount = INTEGER_MAX_VALUE;

  private constructor(fragment: FlexibleFragment) {
    this.fragments.add(fragment);
  }

  private add(fragment: FlexibleFragment): void {
    this.fragments.add(fragment);
  }

  public getMinimalLineCount(): number {
    if (this.minimalLineCount === INTEGER_MAX_VALUE) {
      for (const fragment of this.fragments) {
        if (this.minimalLineCount > fragment.getLineCount()) {
          this.minimalLineCount = fragment.getLineCount();
        }
      }
    }

    return this.minimalLineCount;
  }
}

function createGroup(
  fragment: FlexibleFragment,
): StartStatementsBlockFragmentGroup {
  const constructor =
    StartStatementsBlockFragmentGroup as unknown as GroupConstructor;
  return new constructor(fragment);
}

function addToGroup(
  group: StartStatementsBlockFragmentGroup,
  fragment: FlexibleFragment,
): void {
  (group as unknown as MutableGroup).add(fragment);
}

export class StartStatementsBlockFragment
  extends StartFlexibleBlockFragment
  implements JavaFragment
{
  public static readonly Group = StartStatementsBlockFragmentGroup;

  protected group: StartStatementsBlockFragmentGroup;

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
    super(minimalLineCount, lineCount, maximalLineCount, weight, label);

    if (arguments.length === 5) {
      this.group = createGroup(this);
    } else {
      this.group = group as StartStatementsBlockFragmentGroup;
      addToGroup(this.group, this);
    }
  }

  public getGroup(): StartStatementsBlockFragmentGroup {
    return this.group;
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitStartStatementsBlockFragment" in visitor) {
      visitor.visitStartStatementsBlockFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
