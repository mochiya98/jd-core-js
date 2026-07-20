/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ObjectType } from "../type/ObjectType.ts";
import type { Type } from "../type/Type.ts";
import { BaseExpression } from "./BaseExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class ObjectTypeReferenceExpression extends BaseExpression {
  protected lineNumber: number;
  protected type: ObjectType;
  protected explicit: boolean;

  public constructor(type: ObjectType);
  public constructor(lineNumber: number, type: ObjectType);
  public constructor(type: ObjectType, explicit: boolean);
  public constructor(lineNumber: number, type: ObjectType, explicit: boolean);
  public constructor(
    lineNumberOrType: number | ObjectType,
    typeOrExplicit?: ObjectType | boolean,
    explicit = true,
  ) {
    super();
    if (typeof lineNumberOrType === "number") {
      this.lineNumber = lineNumberOrType | 0;
      this.type = typeOrExplicit as ObjectType;
      this.explicit = explicit;
    } else {
      this.lineNumber = 0;
      this.type = lineNumberOrType;
      this.explicit =
        typeof typeOrExplicit === "boolean" ? typeOrExplicit : true;
    }
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public override getObjectType(): ObjectType {
    return this.type;
  }

  public getType(): Type {
    return this.type;
  }

  public isExplicit(): boolean {
    return this.explicit;
  }

  public setExplicit(explicit: boolean): void {
    this.explicit = explicit;
  }

  public getPriority(): number {
    return 0;
  }

  public override isObjectTypeReferenceExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitObjectTypeReferenceExpression(this);
  }

  public override toString(): string {
    return `ObjectTypeReferenceExpression{${String(this.type)}}`;
  }
}
