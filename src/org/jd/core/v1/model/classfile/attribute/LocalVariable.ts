/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

export class LocalVariable {
  protected startPc: number;
  protected length: number;
  protected name: string | null;
  protected descriptor: string | null;
  protected index: number;

  public constructor(
    startPc: number,
    length: number,
    name: string | null,
    descriptor: string | null,
    index: number,
  ) {
    this.startPc = startPc | 0;
    this.length = length | 0;
    this.name = name;
    this.descriptor = descriptor;
    this.index = index | 0;
  }

  public getStartPc(): number {
    return this.startPc;
  }

  public getLength(): number {
    return this.length;
  }

  public getName(): string | null {
    return this.name;
  }

  public getDescriptor(): string | null {
    return this.descriptor;
  }

  public getIndex(): number {
    return this.index;
  }

  public toString(): string {
    return `LocalVariable{index=${this.index}, name=${this.name}, descriptor=${this.descriptor}, startPc=${this.startPc}, length=${this.length}}`;
  }
}
