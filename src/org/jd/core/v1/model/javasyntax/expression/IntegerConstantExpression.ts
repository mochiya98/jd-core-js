/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { PrimitiveType } from "../type/PrimitiveType.ts";
import type { Type } from "../type/Type.ts";
import { PrimitiveTypeUtil } from "../../../service/converter/classfiletojavasyntax/util/PrimitiveTypeUtil.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

export class IntegerConstantExpression extends AbstractLineNumberTypeExpression {
  protected value: number;

  public constructor(type: Type, value: number);
  public constructor(lineNumber: number, type: Type, value: number);
  public constructor(
    lineNumberOrType: number | Type,
    typeOrValue: Type | number,
    value?: number,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, typeOrValue as Type);
      this.value = value! | 0;
    } else {
      super(lineNumberOrType);
      this.value = (typeOrValue as number) | 0;
    }
  }

  public override getIntegerValue(): number {
    return this.value;
  }

  public override setType(type: Type): void {
    super.setType(type);
  }

  protected checkType(type: Type): boolean {
    if (type === null || type === undefined) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "org.jd.core.v1.model.javasyntax.type.Type.isPrimitiveType()" because "<parameter1>" is null',
      );
    }

    if (type.isPrimitiveType()) {
      const valueType = PrimitiveTypeUtil.getPrimitiveTypeFromValue(this.value);
      return (((type as PrimitiveType).getFlags() & valueType.getFlags()) !== 0);
    }

    return false;
  }

  public override isIntegerConstantExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitIntegerConstantExpression(this);
  }

  public override toString(): string {
    return `IntegerConstantExpression{type=${this.type}, value=${this.value}}`;
  }
}
