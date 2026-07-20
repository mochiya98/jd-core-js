/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrimitiveType } from "../type/PrimitiveType.ts";
import type { Type } from "../type/Type.ts";
import { BaseExpression } from "./BaseExpression.ts";
import type { Expression } from "./Expression.ts";
import { UNKNOWN_LINE_NUMBER } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class CommentExpression extends BaseExpression implements Expression {
  protected text: string;

  public constructor(text: string) {
    super();
    this.text = text;
  }

  public getLineNumber(): number {
    return UNKNOWN_LINE_NUMBER;
  }

  public getType(): Type {
    return PrimitiveType.TYPE_VOID;
  }

  public getText(): string {
    return this.text;
  }

  public getPriority(): number {
    return 0;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitCommentExpression(this);
  }

  public override toString(): string {
    return `CommentExpression{${this.text}}`;
  }
}
