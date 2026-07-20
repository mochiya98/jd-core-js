/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BaseStatement } from "../../../../../../model/javasyntax/statement/BaseStatement.ts";
import type { Statement } from "../../../../../../model/javasyntax/statement/Statement.ts";
import type { StatementVisitor } from "../../../../../../model/javasyntax/statement/StatementVisitor.ts";

export class ClassFileBreakContinueStatement
  extends BaseStatement
  implements Statement
{
  protected offset: number;
  protected targetOffset: number;
  protected continueLabel: boolean;
  protected statement: Statement | null;

  public constructor(offset: number, targetOffset: number) {
    super();
    this.offset = offset | 0;
    this.targetOffset = targetOffset | 0;
    this.continueLabel = false;
    this.statement = null;
  }

  public getOffset(): number {
    return this.offset;
  }

  public getTargetOffset(): number {
    return this.targetOffset;
  }

  public getStatement(): Statement | null {
    return this.statement;
  }

  public isContinueLabel(): boolean {
    return this.continueLabel;
  }

  public setContinueLabel(continueLabel: boolean): void {
    this.continueLabel = continueLabel;
  }

  public setStatement(statement: Statement | null): void {
    this.statement = statement;
  }

  public override accept(visitor: StatementVisitor): void {
    if (this.statement !== null) {
      this.statement.accept(visitor);
    }
  }

  public override toString(): string {
    if (this.statement === null) {
      return "ClassFileBreakContinueStatement{}";
    }

    return `ClassFileBreakContinueStatement{${String(this.statement)}}`;
  }
}
