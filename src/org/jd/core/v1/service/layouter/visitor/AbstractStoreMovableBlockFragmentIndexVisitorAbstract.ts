/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractSearchMovableBlockFragmentVisitor } from "./AbstractSearchMovableBlockFragmentVisitor.ts";

function arrayIndexOutOfBounds(index: number, length: number): Error {
  const error = new Error(`Index ${index} out of bounds for length ${length}`);
  error.name = "ArrayIndexOutOfBoundsException";
  return error;
}

export abstract class AbstractStoreMovableBlockFragmentIndexVisitorAbstract extends AbstractSearchMovableBlockFragmentVisitor {
  protected indexes = new Int32Array(10);
  protected size = 0;
  protected enabled = false;

  public override reset(): void {
    this.size = 0;
    this.depth = 1;
    this.index = 0;
    this.enabled = true;
  }

  public override getIndex(index: number): number;
  public override getIndex(): number;
  public override getIndex(index?: number): number {
    if (index === undefined) {
      return super.getIndex();
    }

    const normalizedIndex = index | 0;
    if (normalizedIndex < 0 || normalizedIndex >= this.indexes.length) {
      throw arrayIndexOutOfBounds(normalizedIndex, this.indexes.length);
    }

    return this.indexes[normalizedIndex]!;
  }

  public getSize(): number {
    return this.size;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  protected storeIndex(): void {
    if (this.size === this.indexes.length) {
      const indexes = new Int32Array((this.size * 2) | 0);
      indexes.set(this.indexes.subarray(0, this.size));
      this.indexes = indexes;
    }

    this.indexes[this.size] = this.index;
    this.size = (this.size + 1) | 0;
  }
}
