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
import { Section } from "../model/Section.ts";

export class BuildSectionsVisitor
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
  protected sections = new DefaultList<Section>();
  protected flexibleFragments = new DefaultList<FlexibleFragment>();
  protected previousSection: Section | null = null;

  public visitFlexibleFragment(fragment: FlexibleFragment): void {
    this.flexibleFragments.add(fragment);
  }

  public visitEndFlexibleBlockFragment(
    fragment: EndFlexibleBlockFragment,
  ): void {
    this.flexibleFragments.add(fragment);
  }

  public visitEndMovableBlockFragment(fragment: EndMovableBlockFragment): void {
    this.flexibleFragments.add(fragment);
  }

  public visitSpacerBetweenMovableBlocksFragment(
    fragment: SpacerBetweenMovableBlocksFragment,
  ): void {
    this.flexibleFragments.add(fragment);
  }

  public visitStartFlexibleBlockFragment(
    fragment: StartFlexibleBlockFragment,
  ): void {
    this.flexibleFragments.add(fragment);
  }

  public visitStartMovableBlockFragment(
    fragment: StartMovableBlockFragment,
  ): void {
    this.flexibleFragments.add(fragment);
  }

  public visitFixedFragment(fragment: FixedFragment): void {
    this.previousSection = new Section(
      this.flexibleFragments,
      fragment,
      this.previousSection,
    );
    this.sections.add(this.previousSection);
    this.flexibleFragments = new DefaultList<FlexibleFragment>();
  }

  public getSections(): DefaultList<Section> {
    this.sections.add(
      new Section(this.flexibleFragments, null, this.previousSection),
    );
    return this.sections;
  }
}
