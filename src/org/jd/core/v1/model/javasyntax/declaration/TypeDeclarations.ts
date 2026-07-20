/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseTypeDeclaration } from "./BaseTypeDeclaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { MemberDeclaration } from "./MemberDeclaration.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class TypeDeclarations
  extends DefaultList<MemberDeclaration>
  implements BaseTypeDeclaration
{
  public constructor(collection: Iterable<MemberDeclaration>) {
    if (collection === null || collection === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    super(collection);
  }

  public isClassDeclaration(): boolean {
    return false;
  }

  public accept(visitor: DeclarationVisitor): void {
    visitor.visitTypeDeclarations(this);
  }
}
