/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BinaryOperatorExpression } from "../../../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../../../../../model/javasyntax/expression/Expression.ts";
import { PrimitiveType } from "../../../../../../model/javasyntax/type/PrimitiveType.ts";

export class ClassFileCmpExpression extends BinaryOperatorExpression {
  public constructor(
    lineNumber: number,
    leftExpression: Expression,
    rightExpression: Expression,
  ) {
    super(
      lineNumber,
      PrimitiveType.TYPE_INT,
      leftExpression,
      "cmp",
      rightExpression,
      7,
    );
  }
}
