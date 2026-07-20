/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Fragment } from "./Fragment.ts";
import type { FragmentVisitor } from "./FragmentVisitor.ts";

export abstract class FlexibleFragment implements Fragment {
  protected readonly minimalLineCount: number;
  protected maximalLineCount: number;
  protected initialLineCount: number;
  protected lineCount: number;
  protected readonly weight: number;
  protected readonly label: string | null;

  public constructor(
    minimalLineCount: number,
    lineCount: number,
    maximalLineCount: number,
    weight: number,
    label: string | null,
  ) {
    this.minimalLineCount = minimalLineCount | 0;
    this.maximalLineCount = maximalLineCount | 0;
    this.initialLineCount = this.lineCount = lineCount | 0;
    this.weight = weight | 0;
    this.label = label;
  }

  public resetLineCount(): void {
    this.lineCount = this.initialLineCount;
  }

  public getMinimalLineCount(): number {
    return this.minimalLineCount;
  }

  public getMaximalLineCount(): number {
    return this.maximalLineCount;
  }

  public getInitialLineCount(): number {
    return this.initialLineCount;
  }

  public getLineCount(): number {
    return this.lineCount;
  }

  public getWeight(): number {
    return this.weight;
  }

  public getLabel(): string | null {
    return this.label;
  }

  public incLineCount(_force: boolean): boolean {
    if (this.lineCount < this.maximalLineCount) {
      this.lineCount = (this.lineCount + 1) | 0;
      return true;
    }

    return false;
  }

  public decLineCount(_force: boolean): boolean {
    if (this.lineCount > this.minimalLineCount) {
      this.lineCount = (this.lineCount - 1) | 0;
      return true;
    }

    return false;
  }

  public toString(): string {
    return (
      `{minimal-line-count=${this.getMinimalLineCount()}` +
      `, maximal-line-count=${this.getMaximalLineCount()}` +
      `, initial-line-count=${this.getInitialLineCount()}` +
      `, line-count=${this.getLineCount()}` +
      `, weight=${this.getWeight()}` +
      (this.getLabel() !== null ? `, label='${this.label}'}` : "}")
    );
  }

  public accept(visitor: FragmentVisitor): void {
    visitor.visitFlexibleFragment(this);
  }
}
