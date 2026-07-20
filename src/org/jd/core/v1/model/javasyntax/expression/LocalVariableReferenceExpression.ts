/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Type } from "../type/Type.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class LocalVariableReferenceExpression extends AbstractLineNumberTypeExpression {
  protected name: string;

  public constructor(type: Type, name: string);
  public constructor(lineNumber: number, type: Type, name: string);
  public constructor(
    lineNumberOrType: number | Type,
    typeOrName: Type | string,
    name?: string,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, typeOrName as Type);
      this.name = name!;
    } else {
      super(lineNumberOrType);
      this.name = typeOrName as string;
    }
  }

  public override getName(): string {
    return this.name;
  }

  public override isLocalVariableReferenceExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitLocalVariableReferenceExpression(this);
  }

  public override toString(): string {
    return `LocalVariableReferenceExpression{type=${String(this.type)}, name=${String(this.name)}}`;
  }
}
