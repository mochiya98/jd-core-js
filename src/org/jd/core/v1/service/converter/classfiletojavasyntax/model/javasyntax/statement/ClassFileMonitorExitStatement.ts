/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Expression } from "../../../../../../model/javasyntax/expression/Expression.ts";
import { CommentStatement } from "../../../../../../model/javasyntax/statement/CommentStatement.ts";

export class ClassFileMonitorExitStatement extends CommentStatement {
  protected monitor: Expression | null;

  public constructor(monitor: Expression | null) {
    super(`/* monitor exit ${String(monitor)} */`);
    this.monitor = monitor;
  }

  public override getMonitor(): Expression {
    return this.monitor as Expression;
  }

  public override isMonitorExitStatement(): boolean {
    return true;
  }

  public override toString(): string {
    return `ClassFileMonitorExitStatement{${String(this.monitor)}}`;
  }
}
