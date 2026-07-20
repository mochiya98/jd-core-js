/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { FlexibleFragment } from "../fragment/FlexibleFragment.ts";
import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function javaStringHash(value: string): number {
  let hash = 0;

  for (let index = 0; index < value.length; index++) {
    hash = (Math.imul(31, hash) + value.charCodeAt(index)) | 0;
  }

  return (hash ^ (hash >>> 16)) | 0;
}

interface JavaStringHashMapNode<V> {
  readonly hash: number;
  readonly key: string;
  value: V;
  next: JavaStringHashMapNode<V> | null;
}

class JavaStringHashMap<V> {
  private table: Array<JavaStringHashMapNode<V> | null> | null = null;
  private sizeValue = 0;
  private threshold = 0;
  private modCount = 0;

  public size(): number {
    return this.sizeValue;
  }

  public isEmpty(): boolean {
    return this.sizeValue === 0;
  }

  public get(key: string): V | null {
    const node = this.getNode(javaStringHash(key), key);
    return node === null ? null : node.value;
  }

  public containsKey(key: string): boolean {
    return this.getNode(javaStringHash(key), key) !== null;
  }

  public put(key: string, value: V): V | null {
    const hash = javaStringHash(key);
    let table = this.table;

    if (table === null || table.length === 0) {
      table = this.resize();
    }

    const index = hash & (table.length - 1);
    const first = table[index] ?? null;

    if (first === null) {
      table[index] = { hash, key, value, next: null };
    } else {
      let node = first;

      for (;;) {
        if (node.hash === hash && node.key === key) {
          const previous = node.value;
          node.value = value;
          return previous;
        }

        if (node.next === null) {
          node.next = { hash, key, value, next: null };
          break;
        }

        node = node.next;
      }
    }

    this.modCount++;
    this.sizeValue++;

    if (this.sizeValue > this.threshold) {
      this.resize();
    }

    return null;
  }

  public remove(key: string): V | null {
    const table = this.table;

    if (table === null || table.length === 0) {
      return null;
    }

    const hash = javaStringHash(key);
    const index = hash & (table.length - 1);
    let previous: JavaStringHashMapNode<V> | null = null;
    let node = table[index] ?? null;

    while (node !== null) {
      if (node.hash === hash && node.key === key) {
        if (previous === null) {
          table[index] = node.next;
        } else {
          previous.next = node.next;
        }

        this.modCount++;
        this.sizeValue--;
        return node.value;
      }

      previous = node;
      node = node.next;
    }

    return null;
  }

  public values(): Iterable<V> {
    const owner = this;

    return {
      [Symbol.iterator](): Iterator<V> {
        const table = owner.table;
        const expectedModCount = owner.modCount;

        return (function* iterate(): Generator<V> {
          if (table !== null) {
            for (const first of table) {
              let node = first ?? null;

              while (node !== null) {
                if (owner.modCount !== expectedModCount) {
                  throw javaError("ConcurrentModificationException");
                }

                yield node.value;
                node = node.next;
              }
            }
          }

          if (owner.modCount !== expectedModCount) {
            throw javaError("ConcurrentModificationException");
          }
        })();
      },
    };
  }

  private getNode(hash: number, key: string): JavaStringHashMapNode<V> | null {
    const table = this.table;

    if (table === null || table.length === 0) {
      return null;
    }

    let node = table[hash & (table.length - 1)] ?? null;

    while (node !== null) {
      if (node.hash === hash && node.key === key) {
        return node;
      }

      node = node.next;
    }

    return null;
  }

  private resize(): Array<JavaStringHashMapNode<V> | null> {
    const oldTable = this.table;
    const oldCapacity = oldTable?.length ?? 0;
    const oldThreshold = this.threshold;
    let newCapacity: number;
    let newThreshold = 0;

    if (oldCapacity > 0) {
      newCapacity = oldCapacity << 1;
      newThreshold = oldThreshold << 1;
    } else if (oldThreshold > 0) {
      newCapacity = oldThreshold;
    } else {
      newCapacity = 16;
      newThreshold = 12;
    }

    if (newThreshold === 0) {
      newThreshold = Math.floor(newCapacity * 0.75);
    }

    this.threshold = newThreshold;
    const newTable = new Array<JavaStringHashMapNode<V> | null>(
      newCapacity,
    ).fill(null);
    this.table = newTable;

    if (oldTable === null) {
      return newTable;
    }

    for (let index = 0; index < oldCapacity; index++) {
      const first = oldTable[index] ?? null;

      if (first === null) {
        continue;
      }

      if (first.next === null) {
        newTable[first.hash & (newCapacity - 1)] = first;
        continue;
      }

      let lowHead: JavaStringHashMapNode<V> | null = null;
      let lowTail: JavaStringHashMapNode<V> | null = null;
      let highHead: JavaStringHashMapNode<V> | null = null;
      let highTail: JavaStringHashMapNode<V> | null = null;
      let node: JavaStringHashMapNode<V> | null = first;

      while (node !== null) {
        const next: JavaStringHashMapNode<V> | null = node.next;

        if ((node.hash & oldCapacity) === 0) {
          if (lowTail === null) {
            lowHead = node;
          } else {
            lowTail.next = node;
          }
          lowTail = node;
        } else {
          if (highTail === null) {
            highHead = node;
          } else {
            highTail.next = node;
          }
          highTail = node;
        }

        node = next;
      }

      if (lowTail !== null) {
        lowTail.next = null;
        newTable[index] = lowHead;
      }
      if (highTail !== null) {
        highTail.next = null;
        newTable[index + oldCapacity] = highHead;
      }
    }

    return newTable;
  }
}

export class ImportsFragmentImport {
  protected internalName: string;
  protected qualifiedName: string | null;
  protected counter: number;

  public constructor(internalName: string, qualifiedName: string | null) {
    this.internalName = internalName;
    this.qualifiedName = qualifiedName;
    this.counter = 1;
  }

  public getInternalName(): string {
    return this.internalName;
  }

  public getQualifiedName(): string | null {
    return this.qualifiedName;
  }

  public getCounter(): number {
    return this.counter;
  }

  public incCounter(): void {
    this.counter = (this.counter + 1) | 0;
  }
}

export class ImportsFragment extends FlexibleFragment implements JavaFragment {
  public static readonly Import = ImportsFragmentImport;

  protected readonly importMap =
    new JavaStringHashMap<ImportsFragmentImport>();

  public constructor(weight: number) {
    super(0, -1, -1, weight, "Imports");
  }

  public addImport(internalName: string, qualifiedName: string | null): void {
    const importValue = this.importMap.get(internalName);

    if (importValue === null) {
      this.importMap.put(
        internalName,
        new ImportsFragmentImport(internalName, qualifiedName),
      );
    } else {
      importValue.incCounter();
    }
  }

  public incCounter(internalName: string): boolean {
    const importValue = this.importMap.get(internalName);

    if (importValue === null) {
      return false;
    }

    importValue.incCounter();
    return true;
  }

  public isEmpty(): boolean {
    return this.importMap.isEmpty();
  }

  public initLineCounts(): void {
    const size = this.importMap.size() | 0;
    this.maximalLineCount = this.initialLineCount = this.lineCount = size;
  }

  public contains(internalName: string): boolean {
    return this.importMap.containsKey(internalName);
  }

  public override getLineCount(): number {
    return this.lineCount;
  }

  public getImports(): Iterable<ImportsFragmentImport> {
    const lineCount = this.getLineCount();
    const size = this.importMap.size();

    if (lineCount < size) {
      const imports = Array.from(this.importMap.values());
      imports.sort(
        (left, right) => (right.getCounter() - left.getCounter()) | 0,
      );

      if (lineCount < 0) {
        throw javaError("IndexOutOfBoundsException", `fromIndex = ${lineCount}`);
      }

      for (let index = lineCount; index < size; index++) {
        this.importMap.remove(imports[index]!.getInternalName());
      }

      imports.length = lineCount;
      return imports;
    }

    return this.importMap.values();
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitImportsFragment" in visitor) {
      visitor.visitImportsFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
