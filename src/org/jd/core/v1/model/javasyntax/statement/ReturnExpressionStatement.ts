/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Expression } from "../expression/Expression.ts";
import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    const error = new Error();
    error.name = "NullPointerException";
    throw error;
  }

  return value;
}

export class ReturnExpressionStatement
  extends BaseStatement
  implements Statement
{
  protected lineNumber: number;
  protected expression: Expression | null;

  public constructor(expression: Expression | null);
  public constructor(lineNumber: number, expression: Expression | null);
  public constructor(
    lineNumberOrExpression: number | Expression | null,
    expression?: Expression | null,
  ) {
    super();

    if (typeof lineNumberOrExpression === "number") {
      this.lineNumber = lineNumberOrExpression | 0;
      this.expression = expression as Expression | null;
    } else {
      this.lineNumber =
        requireJavaReference(lineNumberOrExpression).getLineNumber() | 0;
      this.expression = lineNumberOrExpression;
    }
  }

  public override getLineNumber(): number {
    return this.lineNumber;
  }

  public setLineNumber(lineNumber: number): void {
    this.lineNumber = lineNumber | 0;
  }

  public override getExpression(): Expression {
    return this.expression as Expression;
  }

  public setExpression(expression: Expression | null): void {
    this.expression = expression;
  }

  public getGenericExpression<T extends Expression>(): T {
    return this.expression as T;
  }

  public override isReturnExpressionStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitReturnExpressionStatement(this);
  }

  public override toString(): string {
    return `ReturnExpressionStatement{return ${String(this.expression)}}`;
  }
}
