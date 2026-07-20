/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BasicBlock } from "../model/cfg/BasicBlock.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

class WatchDogLink {
  protected readonly parentIndex: number;
  protected readonly childIndex: number;

  public constructor(parent: BasicBlock, child: BasicBlock) {
    if (parent === null) {
      throw javaError("NullPointerException");
    }
    this.parentIndex = parent.getIndex();
    if (child === null) {
      throw javaError("NullPointerException");
    }
    this.childIndex = child.getIndex();
  }

  public hashCode(): number {
    return (
      4_807_589 +
      this.parentIndex +
      Math.imul(31, this.childIndex)
    ) | 0;
  }

  public equals(other: unknown): boolean {
    if (other === null) {
      throw javaError("NullPointerException");
    }
    if (!(other instanceof WatchDogLink)) {
      throw javaError("ClassCastException");
    }

    return (
      this.parentIndex === other.parentIndex &&
      this.childIndex === other.childIndex
    );
  }
}

class WatchDogLinkSet {
  protected readonly buckets = new Map<number, WatchDogLink[]>();

  public clear(): void {
    this.buckets.clear();
  }

  public contains(link: WatchDogLink): boolean {
    const bucket = this.buckets.get(link.hashCode());
    return bucket?.some((value) => value.equals(link)) ?? false;
  }

  public add(link: WatchDogLink): boolean {
    const hashCode = link.hashCode();
    const bucket = this.buckets.get(hashCode);
    if (bucket === undefined) {
      this.buckets.set(hashCode, [link]);
      return true;
    }
    if (bucket.some((value) => value.equals(link))) {
      return false;
    }
    bucket.push(link);
    return true;
  }
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.WatchDog. */
export class WatchDog {
  protected static readonly Link = WatchDogLink;
  protected links = new WatchDogLinkSet();

  public clear(): void {
    this.links.clear();
  }

  public check(parent: BasicBlock, child: BasicBlock): void {
    if (child === null) {
      throw javaError("NullPointerException");
    }
    if (!child.matchType(BasicBlock.GROUP_END)) {
      const link = new WatchDog.Link(parent, child);

      if (this.links.contains(link)) {
        throw javaError(
          "RuntimeException",
          `CFG watchdog: parent=${parent}, child=${child}`,
        );
      }

      this.links.add(link);
    }
  }
}
