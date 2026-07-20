/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseStatement } from "../statement/BaseStatement.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";

export abstract class AbstractLambdaExpression extends AbstractLineNumberTypeExpression {
  protected statements: BaseStatement | null;

  protected constructor(type: Type, statements: BaseStatement | null);
  protected constructor(
    lineNumber: number,
    type: Type,
    statements: BaseStatement | null,
  );
  protected constructor(
    lineNumberOrType: number | Type,
    typeOrStatements: Type | BaseStatement | null,
    statements?: BaseStatement | null,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, typeOrStatements as Type);
      this.statements = statements as BaseStatement | null;
    } else {
      super(lineNumberOrType);
      this.statements = typeOrStatements as BaseStatement | null;
    }
  }

  public override getPriority(): number {
    return 17;
  }

  public getStatements(): BaseStatement | null {
    return this.statements;
  }
}
