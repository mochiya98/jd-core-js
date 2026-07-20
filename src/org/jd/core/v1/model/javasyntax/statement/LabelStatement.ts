/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export class LabelStatement extends BaseStatement implements Statement {
  protected label: string | null;
  protected statement: Statement | null;

  public constructor(label: string | null, statement: Statement | null) {
    super();
    this.label = label;
    this.statement = statement;
  }

  public getLabel(): string | null {
    return this.label;
  }

  public getStatement(): Statement | null {
    return this.statement;
  }

  public override isLabelStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitLabelStatement(this);
  }

  public override toString(): string {
    return `LabelStatement{${String(this.label)}: ${String(this.statement)}}`;
  }
}
