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
import { DefaultList } from "../../../util/DefaultList.ts";

export class UpdateSpacerBetweenMovableBlocksVisitor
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
  protected blocks = new DefaultList<StartMovableBlockFragment>();
  protected spacers = new DefaultList<
    SpacerBetweenMovableBlocksFragment | null
  >();

  protected lastStartMovableBlockFragmentType = 0;
  protected lastSpacer: SpacerBetweenMovableBlocksFragment | null = null;
  protected depth = 0;

  public reset(): void {
    this.lastStartMovableBlockFragmentType = 0;
    this.lastSpacer = null;
    this.depth = 0;
  }

  public visitStartMovableBlockFragment(
    fragment: StartMovableBlockFragment,
  ): void {
    if (this.lastSpacer !== null) {
      if (
        this.lastStartMovableBlockFragmentType === 2 &&
        fragment.getType() === 2
      ) {
        this.lastSpacer.setInitialLineCount(1);
      } else {
        this.lastSpacer.setInitialLineCount(2);
      }
    }

    if (this.depth !== 0) {
      this.blocks.add(fragment);
      this.spacers.add(this.lastSpacer);
      this.lastSpacer = null;
    }

    this.lastStartMovableBlockFragmentType = fragment.getType() | 0;
    this.depth = 1;
  }

  public visitEndMovableBlockFragment(_fragment: EndMovableBlockFragment): void {
    if (this.depth !== 1) {
      this.lastSpacer = this.spacers.remove(this.spacers.size() - 1);
      this.lastStartMovableBlockFragmentType =
        this.blocks.removeLast().getType() | 0;
    }

    this.depth = 0;
  }

  public visitSpacerBetweenMovableBlocksFragment(
    fragment: SpacerBetweenMovableBlocksFragment,
  ): void {
    this.lastSpacer = fragment;
  }

  public visitFlexibleFragment(_fragment: FlexibleFragment): void {}

  public visitEndFlexibleBlockFragment(
    _fragment: EndFlexibleBlockFragment,
  ): void {}

  public visitStartFlexibleBlockFragment(
    _fragment: StartFlexibleBlockFragment,
  ): void {}

  public visitFixedFragment(_fragment: FixedFragment): void {}
}
