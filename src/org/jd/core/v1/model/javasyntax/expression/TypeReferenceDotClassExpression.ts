/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ObjectType } from "../type/ObjectType.ts";
import type { Type } from "../type/Type.ts";
import { BaseExpression } from "./BaseExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class TypeReferenceDotClassExpression extends BaseExpression {
  protected lineNumber: number;
  protected typeDotClass: Type;
  protected type: Type;

  public constructor(typeDotClass: Type);
  public constructor(lineNumber: number, typeDotClass: Type);
  public constructor(lineNumberOrType: number | Type, typeDotClass?: Type) {
    super();
    if (typeof lineNumberOrType === "number") {
      this.lineNumber = lineNumberOrType | 0;
      this.typeDotClass = typeDotClass!;
    } else {
      this.lineNumber = 0;
      this.typeDotClass = lineNumberOrType;
    }
    this.type = ObjectType.TYPE_CLASS.createType(this.typeDotClass);
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public getTypeDotClass(): Type {
    return this.typeDotClass;
  }

  public getType(): Type {
    return this.type;
  }

  public getPriority(): number {
    return 0;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitTypeReferenceDotClassExpression(this);
  }

  public override toString(): string {
    return `TypeReferenceDotClassExpression{${String(this.typeDotClass)}}`;
  }
}
