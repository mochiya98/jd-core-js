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

export class WhileStatement extends BaseStatement implements Statement {
  protected condition: Expression | null;
  protected statements: BaseStatement | null;

  public constructor(
    condition: Expression | null,
    statements: BaseStatement | null,
  ) {
    super();
    this.condition = condition;
    this.statements = statements;
  }

  public override getCondition(): Expression {
    return this.condition as Expression;
  }

  public setCondition(condition: Expression | null): void {
    this.condition = condition;
  }

  public override getStatements(): BaseStatement {
    return this.statements as BaseStatement;
  }

  public override isWhileStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitWhileStatement(this);
  }
}
