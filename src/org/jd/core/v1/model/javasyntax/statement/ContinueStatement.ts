/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export class ContinueStatement extends BaseStatement implements Statement {
  public static readonly CONTINUE: ContinueStatement = new ContinueStatement(null);

  protected label: string | null;

  public constructor(label: string | null) {
    super();
    this.label = label;
  }

  public getLabel(): string | null {
    return this.label;
  }

  public override isContinueStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitContinueStatement(this);
  }
}
