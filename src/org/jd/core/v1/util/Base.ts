/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DefaultList, JavaIterator } from "./DefaultList.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

/** Port of org.jd.core.v1.util.Base's default single-element behavior. */
export abstract class Base<T> implements Iterable<T> {
  public isList(): boolean {
    return false;
  }

  public getFirst(): T {
    return this as unknown as T;
  }

  public getLast(): T {
    return this as unknown as T;
  }

  public getList(): DefaultList<T> {
    throw javaError("UnsupportedOperationException");
  }

  public size(): number {
    return 1;
  }

  public iterator(): JavaIterator<T> {
    let hasNext = true;
    const value = this as unknown as T;

    return {
      hasNext: (): boolean => hasNext,
      next: (): T => {
        if (hasNext) {
          hasNext = false;
          return value;
        }

        throw javaError("NoSuchElementException");
      },
      remove: (): void => {
        throw javaError("UnsupportedOperationException");
      },
    };
  }

  public [Symbol.iterator](): Iterator<T> {
    const iterator = this.iterator();

    return {
      next: (): IteratorResult<T> => {
        if (!iterator.hasNext()) {
          return { done: true, value: undefined };
        }

        return { done: false, value: iterator.next() };
      },
    };
  }
}
