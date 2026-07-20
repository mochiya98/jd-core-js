/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Expression } from "../../../../../../model/javasyntax/expression/Expression.ts";
import type { BaseStatement } from "../../../../../../model/javasyntax/statement/BaseStatement.ts";
import { ForEachStatement } from "../../../../../../model/javasyntax/statement/ForEachStatement.ts";
import type { AbstractLocalVariable } from "../../localvariable/AbstractLocalVariable.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class ClassFileForEachStatement extends ForEachStatement {
  protected localVariable: AbstractLocalVariable;

  public constructor(
    localVariable: AbstractLocalVariable | null,
    expression: Expression | null,
    statements: BaseStatement | null,
  ) {
    if (localVariable === null || localVariable === undefined) {
      throw javaError("NullPointerException");
    }

    super(localVariable.getType(), null, expression, statements);
    this.localVariable = localVariable;
  }

  public override getName(): string | null {
    return this.localVariable.getName();
  }

  public override toString(): string {
    return `ClassFileForEachStatement{${String(this.type)} ${String(this.localVariable.getName())} : ${String(this.expression)}}`;
  }
}
