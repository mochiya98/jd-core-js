/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export class ByteCodeStatement extends BaseStatement implements Statement {
  protected text: string | null;

  public constructor(text: string | null) {
    super();
    this.text = text;
  }

  public getText(): string | null {
    return this.text;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitByteCodeStatement(this);
  }
}
