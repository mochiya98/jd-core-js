/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseFormalParameter } from "../declaration/BaseFormalParameter.ts";
import type { BaseStatement } from "../statement/BaseStatement.ts";
import type { Type } from "../type/Type.ts";
import { AbstractLambdaExpression } from "./AbstractLambdaExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class LambdaFormalParametersExpression extends AbstractLambdaExpression {
  protected formalParameters: BaseFormalParameter | null;

  public constructor(
    type: Type,
    formalParameters: BaseFormalParameter | null,
    statements: BaseStatement | null,
  );
  public constructor(
    lineNumber: number,
    type: Type,
    formalParameters: BaseFormalParameter | null,
    statements: BaseStatement | null,
  );
  public constructor(
    lineNumberOrType: number | Type,
    typeOrFormalParameters: Type | BaseFormalParameter | null,
    formalParametersOrStatements: BaseFormalParameter | BaseStatement | null,
    statements?: BaseStatement | null,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(
        lineNumberOrType,
        typeOrFormalParameters as Type,
        statements as BaseStatement | null,
      );
      this.formalParameters =
        formalParametersOrStatements as BaseFormalParameter | null;
    } else {
      super(
        lineNumberOrType,
        formalParametersOrStatements as BaseStatement | null,
      );
      this.formalParameters =
        typeOrFormalParameters as BaseFormalParameter | null;
    }
  }

  public getFormalParameters(): BaseFormalParameter | null {
    return this.formalParameters;
  }

  public setParameters(formalParameters: BaseFormalParameter | null): void {
    this.formalParameters = formalParameters;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitLambdaFormalParametersExpression(this);
  }

  public override toString(): string {
    return `LambdaFormalParametersExpression{${String(this.formalParameters)} -> ${String(this.statements)}}`;
  }
}
