/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ObjectType } from "../type/ObjectType.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLineNumberExpression } from "./AbstractLineNumberExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class StringConstantExpression extends AbstractLineNumberExpression {
  public static readonly EMPTY_STRING = new StringConstantExpression("");

  protected string: string;

  public constructor(string: string);
  public constructor(lineNumber: number, string: string);
  public constructor(lineNumberOrString: number | string, string?: string) {
    if (typeof lineNumberOrString === "number") {
      super(lineNumberOrString);
      this.string = string!;
    } else {
      super();
      this.string = lineNumberOrString;
    }
  }

  public override getStringValue(): string {
    return this.string;
  }

  public override getType(): Type {
    return ObjectType.TYPE_STRING;
  }

  public override isStringConstantExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitStringConstantExpression(this);
  }

  public override toString(): string {
    return `StringConstantExpression{"${this.string}"}`;
  }
}
