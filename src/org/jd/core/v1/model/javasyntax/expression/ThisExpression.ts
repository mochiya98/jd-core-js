/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Type } from "../type/Type.ts";
import { AbstractLineNumberExpression } from "./AbstractLineNumberExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class ThisExpression extends AbstractLineNumberExpression {
  protected type: Type;
  protected explicit: boolean;

  public constructor(type: Type);
  public constructor(lineNumber: number, type: Type);
  public constructor(lineNumberOrType: number | Type, type?: Type) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType);
      this.type = type!;
    } else {
      super();
      this.type = lineNumberOrType;
    }
    this.explicit = true;
  }

  public override getType(): Type {
    return this.type;
  }

  public isExplicit(): boolean {
    return this.explicit;
  }

  public setExplicit(explicit: boolean): void {
    this.explicit = explicit;
  }

  public override isThisExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitThisExpression(this);
  }

  public override toString(): string {
    return `ThisExpression{${String(this.type)}}`;
  }
}
