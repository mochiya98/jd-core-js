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

export class AssertStatement extends BaseStatement implements Statement {
  protected condition: Expression | null;
  protected message: Expression | null;

  public constructor(
    condition: Expression | null,
    message: Expression | null,
  ) {
    super();
    this.condition = condition;
    this.message = message;
  }

  public override getCondition(): Expression {
    return this.condition as Expression;
  }

  public setCondition(condition: Expression | null): void {
    this.condition = condition;
  }

  public getMessage(): Expression | null {
    return this.message;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitAssertStatement(this);
  }
}
