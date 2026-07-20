/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { JavaListIterator } from "../../../util/DefaultList.ts";
import type { Type } from "./Type.ts";
import { Types } from "./Types.ts";

function unsupportedOperation(): never {
  const error = new Error();
  error.name = "UnsupportedOperationException";
  throw error;
}

export class UnmodifiableTypes extends Types {
  public override removeFirst(): Type {
    return unsupportedOperation();
  }

  public override removeLast(): Type {
    return unsupportedOperation();
  }

  public override remove(_index: number): Type {
    return unsupportedOperation();
  }

  public override removeElement(_element: Type): boolean {
    return unsupportedOperation();
  }

  public override clear(): void {
    unsupportedOperation();
  }

  protected removeRange(_fromIndex: number, _toIndex: number): void {
    unsupportedOperation();
  }

  public removeAll(_collection: Iterable<unknown>): boolean {
    return unsupportedOperation();
  }

  public retainAll(_collection: Iterable<unknown>): boolean {
    return unsupportedOperation();
  }

  public override listIterator(index = 0): JavaListIterator<Type> {
    const listIterator = super.listIterator(index);

    return {
      nextIndex: (): number => listIterator.nextIndex(),
      previousIndex: (): number => listIterator.previousIndex(),
      hasNext: (): boolean => listIterator.hasNext(),
      hasPrevious: (): boolean => listIterator.hasPrevious(),
      next: (): Type => listIterator.next(),
      previous: (): Type => listIterator.previous(),
      set: (_element: Type): void => unsupportedOperation(),
      add: (_element: Type): void => unsupportedOperation(),
      remove: (): void => unsupportedOperation(),
    };
  }

  public override set(_index: number, _type: Type): Type {
    return unsupportedOperation();
  }

  public removeIf(_predicate: (type: Type) => boolean): boolean {
    return unsupportedOperation();
  }

  public replaceAll(_unaryOperator: (type: Type) => Type): void {
    unsupportedOperation();
  }
}
