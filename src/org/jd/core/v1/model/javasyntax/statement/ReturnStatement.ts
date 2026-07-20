/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export class ReturnStatement extends BaseStatement implements Statement {
  public static readonly RETURN: ReturnStatement = new ReturnStatement();

  protected constructor() {
    super();
  }

  public override isReturnStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitReturnStatement(this);
  }

  public override toString(): string {
    return "ReturnStatement{}";
  }
}
