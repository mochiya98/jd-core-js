/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import { StartMovableBlockFragment } from "../fragment/StartMovableBlockFragment.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";

export class StartMovableJavaBlockFragment
  extends StartMovableBlockFragment
  implements JavaFragment
{
  public static readonly START_MOVABLE_TYPE_BLOCK =
    new StartMovableJavaBlockFragment(1);
  public static readonly START_MOVABLE_FIELD_BLOCK =
    new StartMovableJavaBlockFragment(2);
  public static readonly START_MOVABLE_METHOD_BLOCK =
    new StartMovableJavaBlockFragment(3);

  protected constructor(type: number) {
    super(type);
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitStartMovableJavaBlockFragment" in visitor) {
      visitor.visitStartMovableJavaBlockFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
