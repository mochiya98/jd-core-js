/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function checkBitIndex(index: number): number {
  const normalized = index | 0;
  if (normalized < 0) {
    throw javaError("IndexOutOfBoundsException", `bitIndex < 0: ${normalized}`);
  }
  return normalized;
}

export interface BitSetLike {
  get(index: number): boolean;
  length(): number;
}

/** Compact Java BitSet-compatible implementation backed by 32-bit words. */
export class JavaBitSet {
  private words: Uint32Array;

  public constructor(initialCapacity = 0) {
    const capacity = initialCapacity | 0;
    if (capacity < 0) {
      throw javaError("NegativeArraySizeException", String(capacity));
    }
    this.words = new Uint32Array((capacity + 31) >>> 5);
  }

  public get(index: number): boolean {
    const normalized = checkBitIndex(index);
    const wordIndex = normalized >>> 5;
    return (
      wordIndex < this.words.length &&
      ((this.words[wordIndex] as number) & (1 << (normalized & 31))) !== 0
    );
  }

  public set(index: number): void {
    const normalized = checkBitIndex(index);
    const wordIndex = normalized >>> 5;
    this.ensureWordLength(wordIndex + 1);
    this.words[wordIndex] =
      ((this.words[wordIndex] as number) | (1 << (normalized & 31))) >>> 0;
  }

  public clear(): void;
  public clear(index: number): void;
  public clear(index?: number): void {
    if (index === undefined) {
      this.words.fill(0);
      return;
    }

    const normalized = checkBitIndex(index);
    const wordIndex = normalized >>> 5;
    if (wordIndex < this.words.length) {
      this.words[wordIndex] =
        ((this.words[wordIndex] as number) & ~(1 << (normalized & 31))) >>> 0;
    }
  }

  public flip(fromIndex: number, toIndex: number): void {
    const from = checkBitIndex(fromIndex);
    const to = checkBitIndex(toIndex);
    if (from > to) {
      throw javaError(
        "IndexOutOfBoundsException",
        `fromIndex: ${from} > toIndex: ${to}`,
      );
    }
    if (from === to) {
      return;
    }

    const firstWordIndex = from >>> 5;
    const lastWordIndex = (to - 1) >>> 5;
    this.ensureWordLength(lastWordIndex + 1);

    const firstMask = (0xffffffff << (from & 31)) >>> 0;
    const endBit = to & 31;
    const lastMask =
      endBit === 0 ? 0xffffffff : (0xffffffff >>> (32 - endBit)) >>> 0;

    if (firstWordIndex === lastWordIndex) {
      this.words[firstWordIndex] =
        ((this.words[firstWordIndex] as number) ^ (firstMask & lastMask)) >>> 0;
      return;
    }

    this.words[firstWordIndex] =
      ((this.words[firstWordIndex] as number) ^ firstMask) >>> 0;
    for (let index = firstWordIndex + 1; index < lastWordIndex; index++) {
      this.words[index] = (~(this.words[index] as number)) >>> 0;
    }
    this.words[lastWordIndex] =
      ((this.words[lastWordIndex] as number) ^ lastMask) >>> 0;
  }

  public and(other: BitSetLike): void {
    if (other instanceof JavaBitSet) {
      const sharedLength = Math.min(this.words.length, other.words.length);
      for (let index = 0; index < sharedLength; index++) {
        this.words[index] =
          ((this.words[index] as number) & (other.words[index] as number)) >>> 0;
      }
      this.words.fill(0, sharedLength);
      return;
    }

    const bitLength = this.length();
    for (let index = 0; index < bitLength; index++) {
      if (this.get(index) && !other.get(index)) {
        this.clear(index);
      }
    }
  }

  public or(other: BitSetLike): void {
    if (other instanceof JavaBitSet) {
      this.ensureWordLength(other.words.length);
      for (let index = 0; index < other.words.length; index++) {
        this.words[index] =
          ((this.words[index] as number) | (other.words[index] as number)) >>> 0;
      }
      return;
    }

    const bitLength = other.length();
    for (let index = 0; index < bitLength; index++) {
      if (other.get(index)) {
        this.set(index);
      }
    }
  }

  public clone(): JavaBitSet {
    const clone = new JavaBitSet();
    clone.words = this.words.slice();
    return clone;
  }

  public equals(other: unknown): boolean {
    if (!(other instanceof JavaBitSet)) {
      return false;
    }

    const maxLength = Math.max(this.words.length, other.words.length);
    for (let index = 0; index < maxLength; index++) {
      if ((this.words[index] ?? 0) !== (other.words[index] ?? 0)) {
        return false;
      }
    }
    return true;
  }

  public cardinality(): number {
    let count = 0;
    for (let index = 0; index < this.words.length; index++) {
      let word = this.words[index] as number;
      word -= (word >>> 1) & 0x55555555;
      word = (word & 0x33333333) + ((word >>> 2) & 0x33333333);
      count += (((word + (word >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
    }
    return count;
  }

  public length(): number {
    for (let index = this.words.length - 1; index >= 0; index--) {
      const word = this.words[index] as number;
      if (word !== 0) {
        return (index << 5) + (32 - Math.clz32(word));
      }
    }
    return 0;
  }

  private ensureWordLength(length: number): void {
    if (length <= this.words.length) {
      return;
    }

    let capacity = Math.max(1, this.words.length);
    while (capacity < length) {
      capacity <<= 1;
    }

    const words = new Uint32Array(capacity);
    words.set(this.words);
    this.words = words;
  }
}
