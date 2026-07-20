/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseExpression } from "../../../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../../../../../model/javasyntax/expression/Expression.ts";
import type { BaseStatement } from "../../../../../../model/javasyntax/statement/BaseStatement.ts";
import { ForStatement } from "../../../../../../model/javasyntax/statement/ForStatement.ts";

export class ClassFileForStatement extends ForStatement {
  protected fromOffset: number;
  protected toOffset: number;

  public constructor(
    fromOffset: number,
    toOffset: number,
    init: BaseExpression | null,
    condition: Expression | null,
    update: BaseExpression | null,
    statements: BaseStatement | null,
  ) {
    super(init, condition, update, statements);
    this.fromOffset = fromOffset | 0;
    this.toOffset = toOffset | 0;
  }

  public getFromOffset(): number {
    return this.fromOffset;
  }

  public getToOffset(): number {
    return this.toOffset;
  }

  public override isForStatement(): boolean {
    return true;
  }

  public override toString(): string {
    const first = this.declaration !== null ? this.declaration : this.init;
    return `ClassFileForStatement{${String(first)}; ${String(this.condition)}; ${String(this.update)}}`;
  }
}
