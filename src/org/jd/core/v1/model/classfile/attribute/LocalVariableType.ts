/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

export class LocalVariableType {
  protected startPc: number;
  protected length: number;
  protected name: string | null;
  protected signature: string | null;
  protected index: number;

  public constructor(
    startPc: number,
    length: number,
    name: string | null,
    signature: string | null,
    index: number,
  ) {
    this.startPc = startPc | 0;
    this.length = length | 0;
    this.name = name;
    this.signature = signature;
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

  public getSignature(): string | null {
    return this.signature;
  }

  public getIndex(): number {
    return this.index;
  }

  public toString(): string {
    return `LocalVariableType{index=${this.index}, name=${this.name}, signature=${this.signature}, index=${this.index}, startPc=${this.startPc}, length=${this.length}}`;
  }
}
