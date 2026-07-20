/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "../../../../../model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../../../../model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../../../../model/javasyntax/type/Type.ts";
import type { TypeMaker } from "../../util/TypeMaker.ts";
import { AbstractLocalVariable } from "./AbstractLocalVariable.ts";
import type { LocalVariableVisitor } from "./LocalVariableVisitor.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function requireType(type: Type): Type {
  if (type === null || type === undefined) {
    throw javaError("NullPointerException");
  }

  return type;
}

function requireTypeMaker(typeMaker: TypeMaker): TypeMaker {
  if (typeMaker === null || typeMaker === undefined) {
    throw javaError("NullPointerException");
  }

  return typeMaker;
}

function requireObjectType(type: Type): ObjectType {
  if (!(type instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }

  return type;
}

function javaObjectEquals(left: object, right: unknown): boolean {
  const equals = (left as { equals?: (other: unknown) => boolean }).equals;
  return typeof equals === "function" ? equals.call(left, right) : left === right;
}

function javaStringEquals(left: string, right: string): boolean {
  if (left === null || left === undefined) {
    throw javaError("NullPointerException");
  }

  return left === right;
}

function arraySuffix(dimension: number): string {
  if (dimension < 0) {
    throw javaError("NegativeArraySizeException", String(dimension));
  }

  return "[]".repeat(dimension);
}

export class ObjectLocalVariable extends AbstractLocalVariable {
  protected typeMaker: TypeMaker;
  protected type: Type;

  public constructor(
    typeMaker: TypeMaker,
    index: number,
    offset: number,
    type: Type,
    name: string | null,
  );
  public constructor(
    typeMaker: TypeMaker,
    index: number,
    offset: number,
    type: Type,
    name: string | null,
    declared: boolean,
  );
  public constructor(
    typeMaker: TypeMaker,
    index: number,
    offset: number,
    objectLocalVariable: ObjectLocalVariable,
  );
  public constructor(
    typeMaker: TypeMaker,
    index: number,
    offset: number,
    typeOrVariable: Type | ObjectLocalVariable,
    name: string | null = null,
    declared?: boolean,
  ) {
    const copying = typeOrVariable instanceof ObjectLocalVariable;
    super(index, offset, copying ? null : name);
    this.typeMaker = typeMaker;
    this.type = copying ? typeOrVariable.type : typeOrVariable;

    if (declared !== undefined) {
      this.declared = declared;
    }
  }

  public override getType(): Type {
    return this.type;
  }

  public setType(typeBounds: Map<string, BaseType>, type: Type): void {
    if (!javaObjectEquals(requireType(this.type), type)) {
      this.type = type;
      this.fireChangeEvent(typeBounds);
    }
  }

  public override getDimension(): number {
    return requireType(this.type).getDimension();
  }

  public override accept(
    visitor: LocalVariableVisitor<unknown, ObjectLocalVariable, unknown>,
  ): void {
    visitor.visitObjectLocalVariable(this);
  }

  public override toString(): string {
    const type = requireType(this.type);
    const name = type.getName();
    let text = `ObjectLocalVariable{${String(
      name === null ? type.getInternalName() : name,
    )}`;

    if (type.getDimension() > 0) {
      text += arraySuffix(type.getDimension());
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
    typeBounds: Map<string, BaseType>,
    value: Type | AbstractLocalVariable,
  ): boolean {
    const type =
      value instanceof AbstractLocalVariable ? value.getType() : value;
    const currentType = requireType(this.type);

    if (currentType.isObjectType()) {
      if (javaObjectEquals(currentType, ObjectType.TYPE_OBJECT)) {
        const otherType = requireType(type);

        if (otherType.getDimension() > 0 || !otherType.isPrimitiveType()) {
          return true;
        }
      }

      const otherType = requireType(type);

      if (otherType.isObjectType()) {
        return requireTypeMaker(this.typeMaker).isAssignable(
          typeBounds,
          requireObjectType(currentType),
          requireObjectType(otherType),
        );
      }
    }

    return false;
  }

  public override typeOnRight(
    typeBounds: Map<string, BaseType>,
    type: Type,
  ): void {
    if (type === ObjectType.TYPE_UNDEFINED_OBJECT) {
      return;
    }

    if (this.type === ObjectType.TYPE_UNDEFINED_OBJECT) {
      this.type = type;
      this.fireChangeEvent(typeBounds);
      return;
    }

    const currentType = requireType(this.type);

    if (
      currentType.getDimension() !== 0 ||
      requireType(type).getDimension() !== 0
    ) {
      return;
    }

    if (currentType.isObjectType()) {
      const currentObjectType = requireObjectType(currentType);

      if (type.isObjectType()) {
        const otherObjectType = requireObjectType(type);

        if (
          javaStringEquals(
            currentObjectType.getInternalName(),
            otherObjectType.getInternalName(),
          )
        ) {
          if (
            currentObjectType.getTypeArguments() === null &&
            otherObjectType.getTypeArguments() !== null
          ) {
            this.type = otherObjectType;
            this.fireChangeEvent(typeBounds);
          }
        } else if (
          requireTypeMaker(this.typeMaker).isAssignable(
            typeBounds,
            currentObjectType,
            otherObjectType,
          )
        ) {
          if (
            currentObjectType.getTypeArguments() === null &&
            otherObjectType.getTypeArguments() !== null
          ) {
            this.type = currentObjectType.createType(
              otherObjectType.getTypeArguments(),
            );
            this.fireChangeEvent(typeBounds);
          }
        }
      }
    } else if (currentType.isGenericType() && type.isGenericType()) {
      this.type = type;
      this.fireChangeEvent(typeBounds);
    }
  }

  public override typeOnLeft(
    typeBounds: Map<string, BaseType>,
    type: Type,
  ): void {
    if (
      type === ObjectType.TYPE_UNDEFINED_OBJECT ||
      javaObjectEquals(requireType(type), ObjectType.TYPE_OBJECT)
    ) {
      return;
    }

    if (this.type === ObjectType.TYPE_UNDEFINED_OBJECT) {
      this.type = type;
      this.fireChangeEvent(typeBounds);
      return;
    }

    const currentType = requireType(this.type);

    if (
      currentType.getDimension() !== 0 ||
      type.getDimension() !== 0 ||
      !currentType.isObjectType() ||
      !type.isObjectType()
    ) {
      return;
    }

    const currentObjectType = requireObjectType(currentType);
    const otherObjectType = requireObjectType(type);

    if (
      javaStringEquals(
        currentObjectType.getInternalName(),
        otherObjectType.getInternalName(),
      )
    ) {
      if (
        currentObjectType.getTypeArguments() === null &&
        otherObjectType.getTypeArguments() !== null
      ) {
        this.type = otherObjectType;
        this.fireChangeEvent(typeBounds);
      }
    } else if (
      requireTypeMaker(this.typeMaker).isAssignable(
        typeBounds,
        otherObjectType,
        currentObjectType,
      )
    ) {
      if (
        currentObjectType.getTypeArguments() === null &&
        otherObjectType.getTypeArguments() !== null
      ) {
        this.type = currentObjectType.createType(
          otherObjectType.getTypeArguments(),
        );
        this.fireChangeEvent(typeBounds);
      }
    }
  }

  public override variableOnRight(
    typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void {
    this.addVariableOnRight(variable);
    this.typeOnRight(typeBounds, variable.getType());
  }

  public override variableOnLeft(
    typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void {
    this.addVariableOnLeft(variable);
    this.typeOnLeft(typeBounds, variable.getType());
  }
}
