/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ArrayVariableInitializer } from "../declaration/ArrayVariableInitializer.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class NewInitializedArray extends AbstractLineNumberTypeExpression {
  protected arrayInitializer: ArrayVariableInitializer;

  public constructor(type: Type, arrayInitializer: ArrayVariableInitializer);
  public constructor(
    lineNumber: number,
    type: Type,
    arrayInitializer: ArrayVariableInitializer,
  );
  public constructor(
    lineNumberOrType: number | Type,
    typeOrArrayInitializer: Type | ArrayVariableInitializer,
    arrayInitializer?: ArrayVariableInitializer,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, typeOrArrayInitializer as Type);
      this.arrayInitializer = arrayInitializer!;
    } else {
      super(lineNumberOrType);
      this.arrayInitializer = typeOrArrayInitializer as ArrayVariableInitializer;
    }
  }

  public getArrayInitializer(): ArrayVariableInitializer {
    return this.arrayInitializer;
  }

  public override getPriority(): number {
    return 0;
  }

  public override isNewInitializedArray(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitNewInitializedArray(this);
  }

  public override toString(): string {
    return `NewInitializedArray{new ${String(this.type)} [${String(this.arrayInitializer)}]}`;
  }
}
