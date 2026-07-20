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

export class ExpressionStatement extends BaseStatement implements Statement {
  protected expression: Expression | null;

  public constructor(expression: Expression | null) {
    super();
    this.expression = expression;
  }

  public override getExpression(): Expression {
    return this.expression as Expression;
  }

  public setExpression(expression: Expression | null): void {
    this.expression = expression;
  }

  public override isExpressionStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitExpressionStatement(this);
  }

  public override toString(): string {
    const expressionText = String(
      requireJavaReference(this.expression).toString(),
    );
    return `ExpressionStatement{${expressionText}}`;
  }
}
