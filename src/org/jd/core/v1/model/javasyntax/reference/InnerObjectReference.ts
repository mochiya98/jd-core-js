/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseTypeArgument } from "../type/BaseTypeArgument.ts";
import { InnerObjectType } from "../type/InnerObjectType.ts";
import type { ObjectType } from "../type/ObjectType.ts";
import type { Reference } from "./Reference.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";

export class InnerObjectReference extends InnerObjectType implements Reference {
  public constructor(innerObjectType: InnerObjectType);
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    outerType: ObjectType,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    dimension: number,
    outerType: ObjectType,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    typeArguments: BaseTypeArgument | null,
    outerType: ObjectType,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    typeArguments: BaseTypeArgument | null,
    dimension: number,
    outerType: ObjectType,
  );
  public constructor(
    innerObjectTypeOrInternalName: InnerObjectType | string,
    qualifiedName?: string | null,
    name?: string,
    typeArgumentsOrDimensionOrOuterType?: BaseTypeArgument | number | ObjectType | null,
    dimensionOrOuterType?: number | ObjectType,
    outerType?: ObjectType,
  ) {
    if (innerObjectTypeOrInternalName instanceof InnerObjectType) {
      super(innerObjectTypeOrInternalName);
    } else if (arguments.length === 4) {
      super(
        innerObjectTypeOrInternalName,
        qualifiedName!,
        name!,
        typeArgumentsOrDimensionOrOuterType as ObjectType,
      );
    } else if (arguments.length === 5) {
      if (typeof typeArgumentsOrDimensionOrOuterType === "number") {
        super(
          innerObjectTypeOrInternalName,
          qualifiedName ?? null,
          name as string,
          typeArgumentsOrDimensionOrOuterType,
          dimensionOrOuterType as ObjectType,
        );
      } else {
        super(
          innerObjectTypeOrInternalName,
          qualifiedName ?? null,
          name as string,
          typeArgumentsOrDimensionOrOuterType as BaseTypeArgument | null,
          dimensionOrOuterType as ObjectType,
        );
      }
    } else {
      super(
        innerObjectTypeOrInternalName,
        qualifiedName!,
        name!,
        typeArgumentsOrDimensionOrOuterType as BaseTypeArgument | null,
        dimensionOrOuterType as number,
        outerType as ObjectType,
      );
    }
  }

  public accept(visitor: ReferenceVisitor): void {
    visitor.visitInnerObjectReference(this);
  }
}
