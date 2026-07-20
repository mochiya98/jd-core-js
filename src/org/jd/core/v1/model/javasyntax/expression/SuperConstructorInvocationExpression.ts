/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ObjectType } from "../type/ObjectType.ts";
import { PrimitiveType } from "../type/PrimitiveType.ts";
import type { BaseExpression } from "./BaseExpression.ts";
import { ConstructorReferenceExpression } from "./ConstructorReferenceExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class SuperConstructorInvocationExpression extends ConstructorReferenceExpression {
  protected parameters: BaseExpression | null;

  public constructor(
    type: ObjectType,
    descriptor: string,
    parameters: BaseExpression | null,
  );
  public constructor(
    lineNumber: number,
    type: ObjectType,
    descriptor: string,
    parameters: BaseExpression | null,
  );
  public constructor(
    lineNumberOrType: number | ObjectType,
    typeOrDescriptor: ObjectType | string,
    descriptorOrParameters: string | BaseExpression | null,
    parameters?: BaseExpression | null,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(
        lineNumberOrType,
        PrimitiveType.TYPE_VOID,
        typeOrDescriptor as ObjectType,
        descriptorOrParameters as string,
      );
      this.parameters = parameters as BaseExpression | null;
    } else {
      super(
        PrimitiveType.TYPE_VOID,
        lineNumberOrType,
        typeOrDescriptor as string,
      );
      this.parameters = descriptorOrParameters as BaseExpression | null;
    }
  }

  public override getParameters(): BaseExpression {
    return this.parameters as BaseExpression;
  }

  public setParameters(parameters: BaseExpression | null): void {
    this.parameters = parameters;
  }

  public override getPriority(): number {
    return 1;
  }

  public override isSuperConstructorInvocationExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitSuperConstructorInvocationExpression(this);
  }

  public override toString(): string {
    return `SuperConstructorInvocationExpression{call super(${String(this.descriptor)})}`;
  }
}
