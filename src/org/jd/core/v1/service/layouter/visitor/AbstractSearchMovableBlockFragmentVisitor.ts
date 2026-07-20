/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { EndFlexibleBlockFragment } from "../../../model/fragment/EndFlexibleBlockFragment.ts";
import type { EndMovableBlockFragment } from "../../../model/fragment/EndMovableBlockFragment.ts";
import type { FixedFragment } from "../../../model/fragment/FixedFragment.ts";
import type { FlexibleFragment } from "../../../model/fragment/FlexibleFragment.ts";
import type { FragmentVisitor } from "../../../model/fragment/FragmentVisitor.ts";
import type { SpacerBetweenMovableBlocksFragment } from "../../../model/fragment/SpacerBetweenMovableBlocksFragment.ts";
import type { StartFlexibleBlockFragment } from "../../../model/fragment/StartFlexibleBlockFragment.ts";
import type { StartMovableBlockFragment } from "../../../model/fragment/StartMovableBlockFragment.ts";

export abstract class AbstractSearchMovableBlockFragmentVisitor
  implements
    FragmentVisitor<
      FlexibleFragment,
      EndFlexibleBlockFragment,
      EndMovableBlockFragment,
      SpacerBetweenMovableBlocksFragment,
      StartFlexibleBlockFragment,
      StartMovableBlockFragment,
      FixedFragment
    >
{
  protected depth = 0;
  protected index = 0;

  public reset(): void {
    this.depth = 1;
    this.index = 0;
  }

  public resetIndex(): void {
    this.index = 0;
  }

  public getDepth(): number {
    return this.depth;
  }

  public getIndex(): number {
    return this.index;
  }

  public visitFlexibleFragment(_fragment: FlexibleFragment): void {
    this.index = (this.index + 1) | 0;
  }

  public visitEndFlexibleBlockFragment(
    _fragment: EndFlexibleBlockFragment,
  ): void {
    this.index = (this.index + 1) | 0;
  }

  public visitEndMovableBlockFragment(
    _fragment: EndMovableBlockFragment,
  ): void {
    this.index = (this.index + 1) | 0;
  }

  public visitSpacerBetweenMovableBlocksFragment(
    _fragment: SpacerBetweenMovableBlocksFragment,
  ): void {
    this.index = (this.index + 1) | 0;
  }

  public visitStartFlexibleBlockFragment(
    _fragment: StartFlexibleBlockFragment,
  ): void {
    this.index = (this.index + 1) | 0;
  }

  public visitStartMovableBlockFragment(
    _fragment: StartMovableBlockFragment,
  ): void {
    this.index = (this.index + 1) | 0;
  }

  public visitFixedFragment(_fragment: FixedFragment): void {}
}
