/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

export class CodeException {
  protected index: number;
  protected startPc: number;
  protected endPc: number;
  protected handlerPc: number;
  protected catchType: number;

  public constructor(
    index: number,
    startPc: number,
    endPc: number,
    handlerPc: number,
    catchType: number,
  ) {
    this.index = index | 0;
    this.startPc = startPc | 0;
    this.endPc = endPc | 0;
    this.handlerPc = handlerPc | 0;
    this.catchType = catchType | 0;
  }

  public getStartPc(): number {
    return this.startPc;
  }

  public getEndPc(): number {
    return this.endPc;
  }

  public getHandlerPc(): number {
    return this.handlerPc;
  }

  public getCatchType(): number {
    return this.catchType;
  }

  public equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }
    if (!(other instanceof CodeException)) {
      return false;
    }
    if (Object.getPrototypeOf(this) !== Object.getPrototypeOf(other)) {
      return false;
    }

    return this.startPc === other.startPc && this.endPc === other.endPc;
  }

  public hashCode(): number {
    return (969815374 + Math.imul(31, this.startPc) + this.endPc) | 0;
  }

  public toString(): string {
    return `CodeException{index=${this.index}, startPc=${this.startPc}, endPc=${this.endPc}, handlerPc=${this.handlerPc}, catchType=${this.catchType}}`;
  }
}
