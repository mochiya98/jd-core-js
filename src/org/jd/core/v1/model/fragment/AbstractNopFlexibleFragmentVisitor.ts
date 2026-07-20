/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Fragment } from "./Fragment.ts";
import type { FragmentVisitor } from "./FragmentVisitor.ts";

export abstract class AbstractNopFlexibleFragmentVisitor<
  FlexibleFragmentValue extends Fragment = Fragment,
  EndFlexibleBlockFragmentValue extends Fragment = Fragment,
  EndMovableBlockFragmentValue extends Fragment = Fragment,
  SpacerBetweenMovableBlocksFragmentValue extends Fragment = Fragment,
  StartFlexibleBlockFragmentValue extends Fragment = Fragment,
  StartMovableBlockFragmentValue extends Fragment = Fragment,
  FixedFragmentValue extends Fragment = Fragment,
> implements
    FragmentVisitor<
      FlexibleFragmentValue,
      EndFlexibleBlockFragmentValue,
      EndMovableBlockFragmentValue,
      SpacerBetweenMovableBlocksFragmentValue,
      StartFlexibleBlockFragmentValue,
      StartMovableBlockFragmentValue,
      FixedFragmentValue
    >
{
  public abstract visitFlexibleFragment(
    fragment: FlexibleFragmentValue,
  ): void;

  public visitEndFlexibleBlockFragment(
    _fragment: EndFlexibleBlockFragmentValue,
  ): void {}

  public visitEndMovableBlockFragment(
    _fragment: EndMovableBlockFragmentValue,
  ): void {}

  public abstract visitSpacerBetweenMovableBlocksFragment(
    fragment: SpacerBetweenMovableBlocksFragmentValue,
  ): void;

  public visitStartFlexibleBlockFragment(
    _fragment: StartFlexibleBlockFragmentValue,
  ): void {}

  public visitStartMovableBlockFragment(
    _fragment: StartMovableBlockFragmentValue,
  ): void {}

  public visitFixedFragment(_fragment: FixedFragmentValue): void {}
}
