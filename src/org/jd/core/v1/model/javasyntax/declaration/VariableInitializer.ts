/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Expression } from "../expression/Expression.ts";
import { NoExpression } from "../expression/NoExpression.ts";
import type { Declaration } from "./Declaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";

export abstract class VariableInitializer<ExpressionValue = unknown> implements Declaration {
  public abstract getLineNumber(): number;

  public isExpressionVariableInitializer(): boolean {
    return false;
  }

  public getExpression(): ExpressionValue {
    return NoExpression.NO_EXPRESSION as unknown as ExpressionValue;
  }

  public abstract accept(visitor: DeclarationVisitor): void;
}
