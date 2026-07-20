/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Expression } from "../expression/Expression.ts";
import type { Type } from "../type/Type.ts";
import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export class ForEachStatement extends BaseStatement implements Statement {
  protected type: Type | null;
  protected name: string | null;
  protected expression: Expression | null;
  protected statements: BaseStatement | null;

  public constructor(
    type: Type | null,
    name: string | null,
    expression: Expression | null,
    statements: BaseStatement | null,
  ) {
    super();
    this.type = type;
    this.name = name;
    this.expression = expression;
    this.statements = statements;
  }

  public getType(): Type | null {
    return this.type;
  }

  public getName(): string | null {
    return this.name;
  }

  public override getExpression(): Expression {
    return this.expression as Expression;
  }

  public setExpression(expression: Expression | null): void {
    this.expression = expression;
  }

  public override getStatements(): BaseStatement {
    return this.statements as BaseStatement;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitForEachStatement(this);
  }
}
