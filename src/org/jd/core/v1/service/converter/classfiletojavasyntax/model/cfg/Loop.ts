/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BasicBlock, BasicBlockSet } from "./BasicBlock.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function memberSetsEqual(
  left: BasicBlockSet | null,
  right: BasicBlockSet | null,
): boolean {
  if (left === null) {
    throw javaError("NullPointerException");
  }
  if (right === null || left.size() !== right.size()) {
    return false;
  }
  for (const member of left) {
    let found = false;
    for (const candidate of right) {
      if (member.equals(candidate)) {
        found = true;
        break;
      }
    }
    if (!found) {
      return false;
    }
  }
  return true;
}

function memberSetHashCode(members: BasicBlockSet | null): number {
  if (members === null) {
    throw javaError("NullPointerException");
  }
  let result = 0;
  for (const member of members) {
    result = (result + member.hashCode()) | 0;
  }
  return result;
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.model.cfg.Loop. */
export class Loop {
  protected start: BasicBlock;
  protected members: BasicBlockSet | null;
  protected end: BasicBlock | null;

  public constructor(
    start: BasicBlock,
    members: BasicBlockSet | null,
    end: BasicBlock | null,
  ) {
    this.start = start;
    this.members = members;
    this.end = end;
  }

  public getStart(): BasicBlock {
    return this.start;
  }

  public setStart(start: BasicBlock): void {
    this.start = start;
  }

  public getMembers(): BasicBlockSet | null {
    return this.members;
  }

  public getEnd(): BasicBlock | null {
    return this.end;
  }

  public setEnd(end: BasicBlock | null): void {
    this.end = end;
  }

  public equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }
    if (
      other === null ||
      typeof other !== "object" ||
      this.constructor !== other.constructor
    ) {
      return false;
    }

    const loop = other as Loop;
    if (!this.start.equals(loop.start)) {
      return false;
    }
    if (!memberSetsEqual(this.members, loop.members)) {
      return false;
    }
    return this.end !== null
      ? this.end.equals(loop.end)
      : loop.end === null;
  }

  public hashCode(): number {
    let result = (258190310 + this.start.hashCode()) | 0;
    result = (Math.imul(31, result) + memberSetHashCode(this.members)) | 0;
    result =
      (Math.imul(31, result) +
        (this.end !== null ? this.end.hashCode() : 0)) |
      0;
    return result;
  }

  public toString(): string {
    let text = `Loop{start=${this.start.getIndex()}, members=[`;

    if (this.members !== null && !this.members.isEmpty()) {
      const iterator = this.members.iterator();
      text += iterator.next().getIndex();
      while (iterator.hasNext()) {
        text += `, ${iterator.next().getIndex()}`;
      }
    }

    return `${text}], end=${this.end === null ? "" : this.end.getIndex()}}`;
  }
}
