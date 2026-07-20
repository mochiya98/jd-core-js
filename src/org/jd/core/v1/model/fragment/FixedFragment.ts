/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Fragment } from "./Fragment.ts";
import type { FragmentVisitor } from "./FragmentVisitor.ts";

export abstract class FixedFragment implements Fragment {
  protected readonly firstLineNumber: number;
  protected readonly lastLineNumber: number;

  public constructor(firstLineNumber: number, lastLineNumber: number) {
    this.firstLineNumber = firstLineNumber | 0;
    this.lastLineNumber = lastLineNumber | 0;
  }

  public getFirstLineNumber(): number {
    return this.firstLineNumber;
  }

  public getLastLineNumber(): number {
    return this.lastLineNumber;
  }

  public toString(): string {
    return `{first-line-number=${this.firstLineNumber}, last-line-number=${this.lastLineNumber}}`;
  }

  public accept(visitor: FragmentVisitor): void {
    visitor.visitFixedFragment(this);
  }
}
