/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractNopTypeArgumentVisitor } from "../../../../model/javasyntax/type/AbstractNopTypeArgumentVisitor.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class PopulateBlackListNamesVisitor extends AbstractNopTypeArgumentVisitor {
  protected blackListNames: Set<string> | null;

  public constructor(blackListNames: Set<string> | null) {
    super();
    this.blackListNames = blackListNames;
  }

  public override visitObjectType(type: ObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    const name = type.getName();
    if (this.blackListNames === null || this.blackListNames === undefined) {
      throw javaError("NullPointerException");
    }
    this.blackListNames.add(name);
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    const name = type.getName();
    if (this.blackListNames === null || this.blackListNames === undefined) {
      throw javaError("NullPointerException");
    }
    this.blackListNames.add(name);
  }

  public override visitGenericType(type: GenericType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    const name = type.getName();
    if (this.blackListNames === null || this.blackListNames === undefined) {
      throw javaError("NullPointerException");
    }
    this.blackListNames.add(name);
  }
}
