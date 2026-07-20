/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { EndMovableBlockFragment } from "../../../model/fragment/EndMovableBlockFragment.ts";
import type { StartMovableBlockFragment } from "../../../model/fragment/StartMovableBlockFragment.ts";
import { AbstractSearchMovableBlockFragmentVisitor } from "../visitor/AbstractSearchMovableBlockFragmentVisitor.ts";
import { AbstractStoreMovableBlockFragmentIndexVisitorAbstract } from "../visitor/AbstractStoreMovableBlockFragmentIndexVisitorAbstract.ts";

class ForwardSearchVisitor extends AbstractSearchMovableBlockFragmentVisitor {
  public override visitEndMovableBlockFragment(
    _fragment: EndMovableBlockFragment,
  ): void {
    this.depth = (this.depth - 1) | 0;
    this.index = (this.index + 1) | 0;
  }

  public override visitStartMovableBlockFragment(
    _fragment: StartMovableBlockFragment,
  ): void {
    this.depth = (this.depth + 1) | 0;
    this.index = (this.index + 1) | 0;
  }
}

class BackwardSearchVisitor extends AbstractSearchMovableBlockFragmentVisitor {
  public override visitEndMovableBlockFragment(
    _fragment: EndMovableBlockFragment,
  ): void {
    this.depth = (this.depth + 1) | 0;
    this.index = (this.index + 1) | 0;
  }

  public override visitStartMovableBlockFragment(
    _fragment: StartMovableBlockFragment,
  ): void {
    this.depth = (this.depth - 1) | 0;
    this.index = (this.index + 1) | 0;
  }
}

class BackwardSearchStartIndexesVisitor extends AbstractStoreMovableBlockFragmentIndexVisitorAbstract {
  public override visitEndMovableBlockFragment(
    _fragment: EndMovableBlockFragment,
  ): void {
    if (this.enabled) {
      this.depth = (this.depth + 1) | 0;
      this.index = (this.index + 1) | 0;
    }
  }

  public override visitStartMovableBlockFragment(
    _fragment: StartMovableBlockFragment,
  ): void {
    if (this.enabled) {
      if (this.depth === 0) {
        this.enabled = false;
      } else {
        this.depth = (this.depth - 1) | 0;
        if (this.depth === 0) {
          this.storeIndex();
        }
        this.index = (this.index + 1) | 0;
      }
    }
  }
}

class ForwardSearchEndIndexesVisitor extends AbstractStoreMovableBlockFragmentIndexVisitorAbstract {
  public override visitEndMovableBlockFragment(
    _fragment: EndMovableBlockFragment,
  ): void {
    if (this.enabled) {
      if (this.depth === 0) {
        this.enabled = false;
      } else {
        this.depth = (this.depth - 1) | 0;
        if (this.depth === 0) {
          this.storeIndex();
        }
        this.index = (this.index + 1) | 0;
      }
    }
  }

  public override visitStartMovableBlockFragment(
    _fragment: StartMovableBlockFragment,
  ): void {
    if (this.enabled) {
      this.depth = (this.depth + 1) | 0;
      this.index = (this.index + 1) | 0;
    }
  }
}

export class VisitorsHolder {
  protected visitor7: AbstractSearchMovableBlockFragmentVisitor | null = null;
  protected visitor8: AbstractSearchMovableBlockFragmentVisitor | null = null;
  protected visitor9: AbstractStoreMovableBlockFragmentIndexVisitorAbstract | null = null;
  protected visitor10: AbstractStoreMovableBlockFragmentIndexVisitorAbstract | null = null;

  public getForwardSearchVisitor(): AbstractSearchMovableBlockFragmentVisitor {
    if (this.visitor7 === null) {
      this.visitor7 = new ForwardSearchVisitor();
    }
    return this.visitor7;
  }

  public getBackwardSearchVisitor(): AbstractSearchMovableBlockFragmentVisitor {
    if (this.visitor8 === null) {
      this.visitor8 = new BackwardSearchVisitor();
    }
    return this.visitor8;
  }

  public getBackwardSearchStartIndexesVisitor(): AbstractStoreMovableBlockFragmentIndexVisitorAbstract {
    if (this.visitor9 === null) {
      this.visitor9 = new BackwardSearchStartIndexesVisitor();
    }
    return this.visitor9;
  }

  public getForwardSearchEndIndexesVisitor(): AbstractStoreMovableBlockFragmentIndexVisitorAbstract {
    if (this.visitor10 === null) {
      this.visitor10 = new ForwardSearchEndIndexesVisitor();
    }
    return this.visitor10;
  }
}
