/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ObjectType } from "../type/ObjectType.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class ConstructorReferenceExpression extends AbstractLineNumberTypeExpression {
  protected objectType: ObjectType;
  protected descriptor: string;

  public constructor(type: Type, objectType: ObjectType, descriptor: string);
  public constructor(
    lineNumber: number,
    type: Type,
    objectType: ObjectType,
    descriptor: string,
  );
  public constructor(
    lineNumberOrType: number | Type,
    typeOrObjectType: Type | ObjectType,
    objectTypeOrDescriptor: ObjectType | string,
    descriptor?: string,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, typeOrObjectType as Type);
      this.objectType = objectTypeOrDescriptor as ObjectType;
      this.descriptor = descriptor!;
    } else {
      super(lineNumberOrType);
      this.objectType = typeOrObjectType as ObjectType;
      this.descriptor = objectTypeOrDescriptor as string;
    }
  }

  public override getObjectType(): ObjectType {
    return this.objectType;
  }

  public override getDescriptor(): string {
    return this.descriptor;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitConstructorReferenceExpression(this);
  }
}
