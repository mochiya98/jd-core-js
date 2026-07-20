/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseStatement } from "../statement/BaseStatement.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLambdaExpression } from "./AbstractLambdaExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

function javaListToString(value: readonly unknown[] | null): string {
  if (value === null) {
    return "null";
  }

  const values: string[] = [];

  for (const element of value) {
    if (element === value) {
      values.push("(this Collection)");
    } else if (element === null) {
      values.push("null");
    } else {
      values.push(String(element));
    }
  }

  return `[${values.join(", ")}]`;
}

export class LambdaIdentifiersExpression extends AbstractLambdaExpression {
  protected returnedType: Type | null;
  protected parameterNames: (string | null)[] | null;

  public constructor(
    type: Type,
    returnedType: Type | null,
    parameterNames: (string | null)[] | null,
    statements: BaseStatement | null,
  );
  public constructor(
    lineNumber: number,
    type: Type,
    returnedType: Type | null,
    parameterNames: (string | null)[] | null,
    statements: BaseStatement | null,
  );
  public constructor(
    lineNumberOrType: number | Type,
    typeOrReturnedType: Type | null,
    returnedTypeOrParameterNames: Type | (string | null)[] | null,
    parameterNamesOrStatements: (string | null)[] | BaseStatement | null,
    statements?: BaseStatement | null,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(
        lineNumberOrType,
        typeOrReturnedType as Type,
        statements as BaseStatement | null,
      );
      this.returnedType = returnedTypeOrParameterNames as Type | null;
      this.parameterNames = parameterNamesOrStatements as
        | (string | null)[]
        | null;
    } else {
      super(
        lineNumberOrType,
        parameterNamesOrStatements as BaseStatement | null,
      );
      this.returnedType = typeOrReturnedType;
      this.parameterNames = returnedTypeOrParameterNames as
        | (string | null)[]
        | null;
    }
  }

  public getReturnedType(): Type | null {
    return this.returnedType;
  }

  public getParameterNames(): (string | null)[] | null {
    return this.parameterNames;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitLambdaIdentifiersExpression(this);
  }

  public override toString(): string {
    return `LambdaIdentifiersExpression{${javaListToString(this.parameterNames)} -> ${String(this.statements)}}`;
  }
}
