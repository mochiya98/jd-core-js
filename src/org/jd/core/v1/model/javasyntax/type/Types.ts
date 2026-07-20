/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { BaseType } from "./BaseType.ts";
import { ObjectType } from "./ObjectType.ts";
import type { Type } from "./Type.ts";
import type { TypeVisitor } from "./TypeVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function isType(value: unknown): value is Type {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) {
    return false;
  }

  const candidate = value as Partial<Record<keyof Type, unknown>>;

  return (
    typeof candidate.getName === "function" &&
    typeof candidate.getDescriptor === "function" &&
    typeof candidate.getDimension === "function" &&
    typeof candidate.createType === "function" &&
    typeof candidate.acceptTypeVisitor === "function"
  );
}

export class Types extends DefaultList<Type> implements BaseType {
  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<Type>);
  public constructor(type: Type, ...types: Type[]);
  public constructor(
    first?: number | Iterable<Type> | Type | null,
    ...types: Type[]
  ) {
    if (arguments.length === 0) {
      super();
      return;
    }

    if (typeof first === "number") {
      super(first);
      return;
    }

    if (isType(first)) {
      super(types.length + 1);
      this.add(first);

      for (const type of types) {
        this.add(type);
      }
      return;
    }

    if (first === null || first === undefined) {
      super();
      throw javaError("NullPointerException");
    }

    super(first);
  }

  public isGenericType(): boolean {
    return false;
  }

  public isInnerObjectType(): boolean {
    return false;
  }

  public isObjectType(): boolean {
    return false;
  }

  public isPrimitiveType(): boolean {
    return false;
  }

  public isTypes(): boolean {
    return true;
  }

  public getOuterType(): Type {
    return ObjectType.TYPE_UNDEFINED_OBJECT;
  }

  public getInternalName(): string {
    return "";
  }

  public acceptTypeVisitor(visitor: TypeVisitor): void {
    visitor.visitTypes(this);
  }
}
