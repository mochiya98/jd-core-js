/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BodyDeclaration } from "../declaration/BodyDeclaration.ts";
import type { ObjectType } from "../type/ObjectType.ts";
import { AbstractLineNumberExpression } from "./AbstractLineNumberExpression.ts";
import type { BaseExpression } from "./BaseExpression.ts";
import type { ExpressionVisitor } from "./ExpressionVisitor.ts";

export class NewExpression extends AbstractLineNumberExpression {
  protected type: ObjectType;
  protected descriptor: string;
  protected parameters: BaseExpression | null = null;
  protected bodyDeclaration: BodyDeclaration | null;

  public constructor(lineNumber: number, type: ObjectType, descriptor: string);
  public constructor(
    lineNumber: number,
    type: ObjectType,
    descriptor: string,
    bodyDeclaration: BodyDeclaration | null,
  );
  public constructor(
    lineNumber: number,
    type: ObjectType,
    descriptor: string,
    bodyDeclaration: BodyDeclaration | null = null,
  ) {
    super(lineNumber);
    this.type = type;
    this.descriptor = descriptor;
    this.bodyDeclaration = bodyDeclaration;
  }

  public override getObjectType(): ObjectType {
    return this.type;
  }

  public setObjectType(type: ObjectType): void {
    this.type = type;
  }

  public override getType(): ObjectType {
    return this.type;
  }

  public setType(type: ObjectType): void {
    this.type = type;
  }

  public override getPriority(): number {
    return 0;
  }

  public override getDescriptor(): string {
    return this.descriptor;
  }

  public override getParameters(): BaseExpression {
    return this.parameters as BaseExpression;
  }

  public setParameters(parameters: BaseExpression | null): void {
    this.parameters = parameters;
  }

  public getBodyDeclaration(): BodyDeclaration | null {
    return this.bodyDeclaration;
  }

  public override isNewExpression(): boolean {
    return true;
  }

  public override accept(visitor: ExpressionVisitor): void {
    visitor.visitNewExpression(this);
  }

  public override toString(): string {
    return `NewExpression{new ${String(this.type)}}`;
  }
}
