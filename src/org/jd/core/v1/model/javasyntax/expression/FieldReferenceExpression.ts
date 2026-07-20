/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Type } from "../type/Type.ts";
import { AbstractLineNumberTypeExpression } from "./AbstractLineNumberTypeExpression.ts";
import type { Expression } from "./Expression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class FieldReferenceExpression extends AbstractLineNumberTypeExpression {
  protected expression: Expression;
  protected internalTypeName: string;
  protected name: string;
  protected descriptor: string;

  public constructor(
    type: Type,
    expression: Expression,
    internalTypeName: string,
    name: string,
    descriptor: string,
  );
  public constructor(
    lineNumber: number,
    type: Type,
    expression: Expression,
    internalTypeName: string,
    name: string,
    descriptor: string,
  );
  public constructor(
    lineNumberOrType: number | Type,
    typeOrExpression: Type | Expression,
    expressionOrInternalTypeName: Expression | string,
    internalTypeNameOrName: string,
    nameOrDescriptor: string,
    descriptor?: string,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, typeOrExpression as Type);
      this.expression = expressionOrInternalTypeName as Expression;
      this.internalTypeName = internalTypeNameOrName;
      this.name = nameOrDescriptor;
      this.descriptor = descriptor!;
    } else {
      super(lineNumberOrType);
      this.expression = typeOrExpression as Expression;
      this.internalTypeName = expressionOrInternalTypeName as string;
      this.name = internalTypeNameOrName;
      this.descriptor = nameOrDescriptor;
    }
  }

  public override getExpression(): Expression {
    return this.expression;
  }

  public setExpression(expression: Expression): void {
    this.expression = expression;
  }

  public override getInternalTypeName(): string {
    return this.internalTypeName;
  }

  public override getName(): string {
    return this.name;
  }

  public setName(name: string): void {
    this.name = name;
  }

  public override getDescriptor(): string {
    return this.descriptor;
  }

  public override isFieldReferenceExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitFieldReferenceExpression(this);
  }

  public override toString(): string {
    return `FieldReferenceExpression{type=${String(this.type)}, expression=${String(this.expression)}, name=${String(this.name)}, descriptor=${String(this.descriptor)}}`;
  }
}
