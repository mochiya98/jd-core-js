/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Fragment } from "./Fragment.ts";

export interface FragmentVisitor<
  FlexibleFragmentValue extends Fragment = Fragment,
  EndFlexibleBlockFragmentValue extends Fragment = Fragment,
  EndMovableBlockFragmentValue extends Fragment = Fragment,
  SpacerBetweenMovableBlocksFragmentValue extends Fragment = Fragment,
  StartFlexibleBlockFragmentValue extends Fragment = Fragment,
  StartMovableBlockFragmentValue extends Fragment = Fragment,
  FixedFragmentValue extends Fragment = Fragment,
> {
  visitFlexibleFragment(fragment: FlexibleFragmentValue): void;
  visitEndFlexibleBlockFragment(fragment: EndFlexibleBlockFragmentValue): void;
  visitEndMovableBlockFragment(fragment: EndMovableBlockFragmentValue): void;
  visitSpacerBetweenMovableBlocksFragment(
    fragment: SpacerBetweenMovableBlocksFragmentValue,
  ): void;
  visitStartFlexibleBlockFragment(
    fragment: StartFlexibleBlockFragmentValue,
  ): void;
  visitStartMovableBlockFragment(fragment: StartMovableBlockFragmentValue): void;
  visitFixedFragment(fragment: FixedFragmentValue): void;
}
