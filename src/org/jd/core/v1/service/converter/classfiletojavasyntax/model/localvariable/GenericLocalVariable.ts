/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "../../../../../model/javasyntax/type/BaseType.ts";
import { GenericType } from "../../../../../model/javasyntax/type/GenericType.ts";
import type { Type } from "../../../../../model/javasyntax/type/Type.ts";
import { AbstractLocalVariable } from "./AbstractLocalVariable.ts";
import type { LocalVariableVisitor } from "./LocalVariableVisitor.ts";

export class GenericLocalVariable extends AbstractLocalVariable {
  protected type: GenericType;

  public constructor(index: number, offset: number, type: GenericType);
  public constructor(
    index: number,
    offset: number,
    type: GenericType,
    name: string | null,
  );
  public constructor(
    index: number,
    offset: number,
    type: GenericType,
    name: string | null = null,
  ) {
    super(index, offset, name);
    this.type = type;
  }

  public override getType(): GenericType {
    return this.type;
  }

  public setType(type: GenericType): void {
    this.type = type;
  }

  public override getDimension(): number {
    return this.type.getDimension();
  }

  public override accept(
    visitor: LocalVariableVisitor<GenericLocalVariable, unknown, unknown>,
  ): void {
    visitor.visitGenericLocalVariable(this);
  }

  public override toString(): string {
    let text = `GenericLocalVariable{${this.type.getName()}`;

    if (this.type.getDimension() > 0) {
      text += "[]".repeat(this.type.getDimension());
    }

    text += ` ${String(this.name)}, index=${this.index}`;

    if (this.next !== null) {
      text += `, next=${String(this.next)}`;
    }

    return `${text}}`;
  }

  public override isAssignableFrom(
    typeBounds: Map<string, BaseType>,
    type: Type,
  ): boolean;
  public override isAssignableFrom(
    typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): boolean;
  public override isAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    value: Type | AbstractLocalVariable,
  ): boolean {
    const otherType =
      value instanceof AbstractLocalVariable ? value.getType() : value;
    return this.type.equals(otherType);
  }

  public override typeOnRight(
    _typeBounds: Map<string, BaseType>,
    _type: Type,
  ): void {}

  public override typeOnLeft(
    _typeBounds: Map<string, BaseType>,
    _type: Type,
  ): void {}

  public override variableOnRight(
    _typeBounds: Map<string, BaseType>,
    _variable: AbstractLocalVariable,
  ): void {}

  public override variableOnLeft(
    _typeBounds: Map<string, BaseType>,
    _variable: AbstractLocalVariable,
  ): void {}
}
