/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BodyDeclaration } from "../../../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { BaseExpression } from "../../../../../../model/javasyntax/expression/BaseExpression.ts";
import { NewExpression } from "../../../../../../model/javasyntax/expression/NewExpression.ts";
import type { BaseType } from "../../../../../../model/javasyntax/type/BaseType.ts";
import type { ObjectType } from "../../../../../../model/javasyntax/type/ObjectType.ts";

export class ClassFileNewExpression extends NewExpression {
  protected parameterTypes: BaseType | null = null;
  protected bound: boolean;

  public constructor(lineNumber: number, type: ObjectType);
  public constructor(
    lineNumber: number,
    type: ObjectType,
    bodyDeclaration: BodyDeclaration | null,
  );
  public constructor(
    lineNumber: number,
    type: ObjectType,
    bodyDeclaration: BodyDeclaration | null,
    bound: boolean,
  );
  public constructor(
    lineNumber: number,
    type: ObjectType,
    bodyDeclaration: BodyDeclaration | null = null,
    bound = false,
  ) {
    super(lineNumber, type, null as unknown as string, bodyDeclaration);
    this.bound = bound;
  }

  public getParameterTypes(): BaseType | null {
    return this.parameterTypes;
  }

  public setParameterTypes(parameterTypes: BaseType | null): void {
    this.parameterTypes = parameterTypes;
  }

  public isBound(): boolean {
    return this.bound;
  }

  public setBound(bound: boolean): void {
    this.bound = bound;
  }

  public set(
    descriptor: string,
    parameterTypes: BaseType | null,
    parameters: BaseExpression | null,
  ): void {
    this.descriptor = descriptor;
    this.parameterTypes = parameterTypes;
    this.parameters = parameters;
  }

  public override toString(): string {
    return `ClassFileNewExpression{new ${String(this.type)}}`;
  }
}
