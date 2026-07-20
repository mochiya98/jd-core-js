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

export class LambdaExpressionStatement
  extends BaseStatement
  implements Statement
{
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

  public override isLambdaExpressionStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitLambdaExpressionStatement(this);
  }

  public override toString(): string {
    return `LambdaExpressionStatement{${String(this.expression)}}`;
  }
}
