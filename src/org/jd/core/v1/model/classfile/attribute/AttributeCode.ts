/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Attribute } from "./Attribute.ts";
import type { CodeException } from "./CodeException.ts";

export class AttributeCode implements Attribute {
  protected maxStack: number;
  protected maxLocals: number;
  protected code: Uint8Array | null;
  protected exceptionTable: (CodeException | null)[] | null;
  protected attributes: Map<string | null, Attribute | null> | null;

  public constructor(
    maxStack: number,
    maxLocals: number,
    code: Uint8Array | null,
    exceptionTable: (CodeException | null)[] | null,
    attributes: Map<string | null, Attribute | null> | null,
  ) {
    this.maxStack = maxStack | 0;
    this.maxLocals = maxLocals | 0;
    this.code = code;
    this.exceptionTable = exceptionTable;
    this.attributes = attributes;
  }

  public getMaxStack(): number {
    return this.maxStack;
  }

  public getMaxLocals(): number {
    return this.maxLocals;
  }

  public getCode(): Uint8Array | null {
    return this.code;
  }

  public getExceptionTable(): (CodeException | null)[] | null {
    return this.exceptionTable;
  }

  public getAttribute<T extends Attribute>(name: string | null): T | null {
    if (this.attributes === null) {
      return null;
    }

    return (this.attributes.get(name) ?? null) as T | null;
  }
}
