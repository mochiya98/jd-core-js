/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { GenericType } from "../../../../../model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../../../../model/javasyntax/type/ObjectType.ts";
import { AbstractLocalVariable } from "./AbstractLocalVariable.ts";
import type { Frame } from "./Frame.ts";
import { GenericLocalVariable } from "./GenericLocalVariable.ts";
import { ObjectLocalVariable } from "./ObjectLocalVariable.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function checkArrayIndex(index: number, length: number): void {
  if (index < 0) {
    throw javaError(
      "ArrayIndexOutOfBoundsException",
      `Index ${index} out of bounds for length ${length}`,
    );
  }
}

function requireLocalVariable(
  localVariable: AbstractLocalVariable,
): AbstractLocalVariable {
  if (localVariable === null || localVariable === undefined) {
    throw javaError("NullPointerException");
  }

  return localVariable;
}

interface LocalVariableSourceState {
  fromOffset: number;
  name: string | null;
}

function sourceState(
  localVariable: AbstractLocalVariable,
): LocalVariableSourceState {
  return localVariable as unknown as LocalVariableSourceState;
}

function requireObjectLocalVariable(
  localVariable: AbstractLocalVariable,
): ObjectLocalVariable {
  if (!(localVariable instanceof ObjectLocalVariable)) {
    throw javaError("ClassCastException");
  }

  return localVariable;
}

function requireFrame(frame: Frame): Frame {
  if (frame === null || frame === undefined) {
    throw javaError("NullPointerException");
  }

  return frame;
}

export class LocalVariableSet {
  protected array: Array<AbstractLocalVariable | null> =
    new Array<AbstractLocalVariable | null>(10).fill(null);
  protected size = 0;

  public add(index: number, newLocalVariable: AbstractLocalVariable): void {
    const javaIndex = index | 0;
    checkArrayIndex(javaIndex, this.array.length);

    if (javaIndex >= this.array.length) {
      const newLength = Math.imul(javaIndex, 2);

      if (newLength < 0) {
        throw javaError("NegativeArraySizeException", String(newLength));
      }

      const previous = this.array;
      this.array = new Array<AbstractLocalVariable | null>(newLength).fill(null);

      for (let slot = 0; slot < previous.length; slot++) {
        this.array[slot] = previous[slot] as AbstractLocalVariable | null;
      }

      this.array[javaIndex] = newLocalVariable;
    } else {
      let localVariable = this.array[javaIndex] as AbstractLocalVariable | null;

      if (localVariable === null) {
        this.array[javaIndex] = newLocalVariable;
      } else {
        const requiredNewLocalVariable = requireLocalVariable(newLocalVariable);

        if (
          sourceState(localVariable).fromOffset <
          sourceState(requiredNewLocalVariable).fromOffset
        ) {
          requiredNewLocalVariable.setNext(localVariable);
          this.array[javaIndex] = requiredNewLocalVariable;
        } else {
          let previous = localVariable;
          localVariable = localVariable.getNext();

          while (
            localVariable !== null &&
            sourceState(localVariable).fromOffset >
              sourceState(requiredNewLocalVariable).fromOffset
          ) {
            previous = localVariable;
            localVariable = localVariable.getNext();
          }

          previous.setNext(requiredNewLocalVariable);
          requiredNewLocalVariable.setNext(localVariable);
        }
      }
    }

    this.size = (this.size + 1) | 0;
  }

  public root(index: number): AbstractLocalVariable | null {
    const javaIndex = index | 0;
    checkArrayIndex(javaIndex, this.array.length);

    if (javaIndex < this.array.length) {
      let localVariable = this.array[javaIndex] as AbstractLocalVariable | null;

      if (localVariable !== null) {
        while (localVariable.getNext() !== null) {
          localVariable = localVariable.getNext() as AbstractLocalVariable;
        }
        return localVariable;
      }
    }

    return null;
  }

  public remove(index: number, offset: number): AbstractLocalVariable | null {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    checkArrayIndex(javaIndex, this.array.length);

    if (javaIndex < this.array.length) {
      let previous: AbstractLocalVariable | null = null;
      let localVariable = this.array[javaIndex] as AbstractLocalVariable | null;

      while (localVariable !== null) {
        if (sourceState(localVariable).fromOffset <= javaOffset) {
          if (previous === null) {
            this.array[javaIndex] = localVariable.getNext();
          } else {
            previous.setNext(localVariable.getNext());
          }

          this.size = (this.size - 1) | 0;
          localVariable.setNext(null);
          return localVariable;
        }

        previous = localVariable;
        localVariable = localVariable.getNext();
      }
    }

    return null;
  }

  public get(index: number, offset: number): AbstractLocalVariable | null {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    checkArrayIndex(javaIndex, this.array.length);

    if (javaIndex < this.array.length) {
      let localVariable = this.array[javaIndex] as AbstractLocalVariable | null;

      while (localVariable !== null) {
        if (sourceState(localVariable).fromOffset <= javaOffset) {
          return localVariable;
        }

        localVariable = localVariable.getNext();
      }
    }

    return null;
  }

  public isEmpty(): boolean {
    return this.size === 0;
  }

  public update(index: number, offset: number, type: ObjectType): void;
  public update(index: number, offset: number, type: GenericType): void;
  public update(
    index: number,
    offset: number,
    type: ObjectType | GenericType,
  ): void {
    if (type instanceof GenericType) {
      this.updateGeneric(index, offset, type);
      return;
    }

    this.updateObject(index, offset, type);
  }

  private updateObject(index: number, offset: number, type: ObjectType): void {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    checkArrayIndex(javaIndex, this.array.length);

    if (javaIndex < this.array.length) {
      let localVariable = this.array[javaIndex] as AbstractLocalVariable | null;

      while (localVariable !== null) {
        if (sourceState(localVariable).fromOffset === javaOffset) {
          const objectLocalVariable = requireObjectLocalVariable(localVariable);
          (
            objectLocalVariable as unknown as {
              type: ObjectType;
            }
          ).type = type;
          break;
        }

        localVariable = localVariable.getNext();
      }
    }
  }

  private updateGeneric(index: number, offset: number, type: GenericType): void {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    checkArrayIndex(javaIndex, this.array.length);

    if (javaIndex < this.array.length) {
      let previous: AbstractLocalVariable | null = null;
      let localVariable = this.array[javaIndex] as AbstractLocalVariable | null;

      while (localVariable !== null) {
        if (sourceState(localVariable).fromOffset === javaOffset) {
          const genericLocalVariable = new GenericLocalVariable(
            javaIndex,
            sourceState(localVariable).fromOffset,
            type,
            sourceState(localVariable).name,
          );
          genericLocalVariable.setNext(localVariable.getNext());

          if (previous === null) {
            this.array[javaIndex] = genericLocalVariable;
          } else {
            previous.setNext(genericLocalVariable);
          }

          break;
        }

        previous = localVariable;
        localVariable = localVariable.getNext();
      }
    }
  }

  public initialize(
    rootFrame: Frame,
  ): Array<AbstractLocalVariable | null> {
    const cache = new Array<AbstractLocalVariable | null>(this.array.length).fill(
      null,
    );

    for (let index = this.array.length - 1; index >= 0; index--) {
      let localVariable = this.array[index] as AbstractLocalVariable | null;

      if (localVariable !== null) {
        let previous: AbstractLocalVariable | null = null;

        while (localVariable.getNext() !== null) {
          previous = localVariable;
          localVariable = localVariable.getNext() as AbstractLocalVariable;
        }

        if (sourceState(localVariable).fromOffset === 0) {
          if (previous === null) {
            this.array[index] = localVariable.getNext();
          } else {
            previous.setNext(localVariable.getNext());
          }

          this.size = (this.size - 1) | 0;
          localVariable.setNext(null);
          requireFrame(rootFrame).addLocalVariable(localVariable);
          cache[index] = localVariable;
        }
      }
    }

    return cache;
  }
}
