/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ObjectType } from "../type/ObjectType.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLineNumberExpression } from "./AbstractLineNumberExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class EnumConstantReferenceExpression extends AbstractLineNumberExpression {
  protected type: ObjectType;
  protected name: string;

  public constructor(type: ObjectType, name: string);
  public constructor(lineNumber: number, type: ObjectType, name: string);
  public constructor(
    lineNumberOrType: number | ObjectType,
    typeOrName: ObjectType | string,
    name?: string,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType);
      this.type = typeOrName as ObjectType;
      this.name = name!;
    } else {
      super();
      this.type = lineNumberOrType;
      this.name = typeOrName as string;
    }
  }

  public override getType(): Type {
    return this.type;
  }

  public override getObjectType(): ObjectType {
    return this.type;
  }

  public override getName(): string {
    return this.name;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitEnumConstantReferenceExpression(this);
  }

  public override toString(): string {
    return `EnumConstantReferenceExpression{type=${String(this.type)}, name=${String(this.name)}}`;
  }
}
