/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { EndMovableBlockFragment } from "../fragment/EndMovableBlockFragment.ts";
import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";

export class EndMovableJavaBlockFragment
  extends EndMovableBlockFragment
  implements JavaFragment
{
  public static readonly END_MOVABLE_BLOCK =
    new EndMovableJavaBlockFragment();

  public constructor() {
    super();
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitEndMovableJavaBlockFragment" in visitor) {
      visitor.visitEndMovableJavaBlockFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
