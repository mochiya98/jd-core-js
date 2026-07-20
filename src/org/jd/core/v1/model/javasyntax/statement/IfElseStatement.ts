/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Expression } from "../expression/Expression.ts";
import type { BaseStatement } from "./BaseStatement.ts";
import { IfStatement } from "./IfStatement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export class IfElseStatement extends IfStatement {
  protected elseStatements: BaseStatement | null;

  public constructor(
    condition: Expression | null,
    statement: BaseStatement | null,
    elseStatements: BaseStatement | null,
  ) {
    super(condition, statement);
    this.elseStatements = elseStatements;
  }

  public override getElseStatements(): BaseStatement {
    return this.elseStatements as BaseStatement;
  }

  public override isIfElseStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitIfElseStatement(this);
  }
}
