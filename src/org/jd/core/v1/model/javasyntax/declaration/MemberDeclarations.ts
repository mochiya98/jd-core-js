/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseMemberDeclaration } from "./BaseMemberDeclaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { MemberDeclaration } from "./MemberDeclaration.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function isMemberDeclaration(value: unknown): value is MemberDeclaration {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) {
    return false;
  }

  const candidate = value as Partial<Record<keyof MemberDeclaration, unknown>>;

  return (
    typeof candidate.accept === "function" &&
    typeof candidate.isClassDeclaration === "function" &&
    typeof candidate.isList === "function" &&
    typeof candidate.getFirst === "function" &&
    typeof candidate.getLast === "function" &&
    typeof candidate.getList === "function" &&
    typeof candidate.size === "function" &&
    typeof candidate.iterator === "function"
  );
}

export class MemberDeclarations
  extends DefaultList<MemberDeclaration>
  implements BaseMemberDeclaration
{
  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<MemberDeclaration>);
  public constructor(
    declaration: MemberDeclaration,
    ...declarations: MemberDeclaration[]
  );
  public constructor(
    first?: number | Iterable<MemberDeclaration> | MemberDeclaration | null,
    ...declarations: MemberDeclaration[]
  ) {
    if (arguments.length === 0) {
      super();
      return;
    }

    if (typeof first === "number") {
      super(first);
      return;
    }

    if (arguments.length > 1) {
      super(first as MemberDeclaration, ...declarations);
      return;
    }

    if (first === null || first === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    if (first instanceof DefaultList) {
      super(first);
      return;
    }

    if (isMemberDeclaration(first)) {
      super(1);
      this.add(first);
      return;
    }

    super(first);
  }

  public isClassDeclaration(): boolean {
    return false;
  }

  public accept(visitor: DeclarationVisitor): void {
    visitor.visitMemberDeclarations(this);
  }
}
