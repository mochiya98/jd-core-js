/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { FlexibleFragment } from "./FlexibleFragment.ts";
import type { FragmentVisitor } from "./FragmentVisitor.ts";

export class EndMovableBlockFragment extends FlexibleFragment {
  public constructor() {
    super(0, 0, 0, 0, "End movable block");
  }

  public override toString(): string {
    return "{end-movable-block}";
  }

  public override accept(visitor: FragmentVisitor): void {
    visitor.visitEndMovableBlockFragment(this);
  }
}
