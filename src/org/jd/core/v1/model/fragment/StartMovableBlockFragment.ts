/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { FlexibleFragment } from "./FlexibleFragment.ts";
import type { FragmentVisitor } from "./FragmentVisitor.ts";

export class StartMovableBlockFragment extends FlexibleFragment {
  protected type: number;

  public constructor(type: number) {
    super(0, 0, 0, 0, "Start movable block");
    this.type = type | 0;
  }

  public getType(): number {
    return this.type;
  }

  public override toString(): string {
    return "{start-movable-block}";
  }

  public override accept(visitor: FragmentVisitor): void {
    visitor.visitStartMovableBlockFragment(this);
  }
}
