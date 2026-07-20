/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseTypeArgument } from "../type/BaseTypeArgument.ts";
import { ObjectType } from "../type/ObjectType.ts";
import type { Reference } from "./Reference.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";

export class ObjectReference extends ObjectType implements Reference {
  public constructor(internalName: string, qualifiedName: string | null, name: string);
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    dimension: number,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    typeArguments: BaseTypeArgument | null,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    typeArguments: BaseTypeArgument | null,
    dimension: number,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    typeArgumentsOrDimension?: BaseTypeArgument | number | null,
    dimension = 0,
  ) {
    if (typeof typeArgumentsOrDimension === "number") {
      super(internalName, qualifiedName, name, typeArgumentsOrDimension);
    } else if (arguments.length === 3) {
      super(internalName, qualifiedName, name);
    } else if (arguments.length === 4) {
      super(internalName, qualifiedName, name, typeArgumentsOrDimension ?? null);
    } else {
      super(internalName, qualifiedName, name, typeArgumentsOrDimension ?? null, dimension);
    }
  }

  public accept(visitor: ReferenceVisitor): void {
    visitor.visitObjectReference(this);
  }
}
