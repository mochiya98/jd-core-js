/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { Expression } from "../expression/Expression.ts";
import { NoExpression } from "../expression/NoExpression.ts";
import type { Type } from "../type/Type.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { VariableInitializer } from "./VariableInitializer.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class ArrayVariableInitializer
  extends DefaultList<VariableInitializer>
  implements VariableInitializer<Expression>
{
  protected type: Type;

  public constructor(type: Type) {
    super();
    this.type = type;
  }

  public getType(): Type {
    return this.type;
  }

  public getLineNumber(): number {
    if (this.isEmpty()) {
      return 0;
    }

    const first = this.get(0);

    if (first === null || first === undefined) {
      throw javaError("NullPointerException");
    }

    return first.getLineNumber();
  }

  public isExpressionVariableInitializer(): boolean {
    return false;
  }

  public getExpression(): Expression {
    return NoExpression.NO_EXPRESSION;
  }

  public accept(visitor: DeclarationVisitor): void {
    visitor.visitArrayVariableInitializer(this);
  }
}
