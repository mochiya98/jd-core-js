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

export class SynchronizedStatement extends BaseStatement implements Statement {
  protected monitor: Expression | null;
  protected statements: BaseStatement | null;

  public constructor(
    monitor: Expression | null,
    statements: BaseStatement | null,
  ) {
    super();
    this.monitor = monitor;
    this.statements = statements;
  }

  public override getMonitor(): Expression {
    return this.monitor as Expression;
  }

  public setMonitor(monitor: Expression | null): void {
    this.monitor = monitor;
  }

  public override getStatements(): BaseStatement {
    return this.statements as BaseStatement;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitSynchronizedStatement(this);
  }
}
