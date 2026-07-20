/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "../../../../../model/javasyntax/type/BaseType.ts";
import { PrimitiveType } from "../../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../../model/javasyntax/type/Type.ts";
import { PrimitiveTypeUtil } from "../../util/PrimitiveTypeUtil.ts";
import { AbstractLocalVariable } from "./AbstractLocalVariable.ts";
import type { LocalVariableVisitor } from "./LocalVariableVisitor.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function requirePrimitiveType(type: Type): PrimitiveType {
  if (!(type instanceof PrimitiveType)) {
    throw javaError("ClassCastException");
  }

  return type;
}

function requirePrimitiveLocalVariable(
  variable: AbstractLocalVariable,
): PrimitiveLocalVariable {
  if (!(variable instanceof PrimitiveLocalVariable)) {
    throw javaError("ClassCastException");
  }

  return variable;
}

export class PrimitiveLocalVariable extends AbstractLocalVariable {
  protected flags: number;

  public constructor(
    index: number,
    offset: number,
    type: PrimitiveType,
    name: string | null,
  );
  public constructor(
    index: number,
    offset: number,
    primitiveLocalVariable: PrimitiveLocalVariable,
  );
  public constructor(
    index: number,
    offset: number,
    typeOrVariable: PrimitiveType | PrimitiveLocalVariable,
    name?: string | null,
  ) {
    const copying = typeOrVariable instanceof PrimitiveLocalVariable;
    super(index, offset, copying ? null : (name ?? null));

    if (!copying) {
      this.flags = typeOrVariable.getFlags() | 0;
      return;
    }

    const valueFlags = typeOrVariable.flags | 0;

    if ((valueFlags & PrimitiveType.FLAG_INT) !== 0) {
      this.flags = valueFlags;
    } else if ((valueFlags & PrimitiveType.FLAG_SHORT) !== 0) {
      this.flags = valueFlags | PrimitiveType.FLAG_INT;
    } else if ((valueFlags & PrimitiveType.FLAG_CHAR) !== 0) {
      this.flags =
        valueFlags | PrimitiveType.FLAG_INT | PrimitiveType.FLAG_SHORT;
    } else if ((valueFlags & PrimitiveType.FLAG_BYTE) !== 0) {
      this.flags =
        valueFlags | PrimitiveType.FLAG_INT | PrimitiveType.FLAG_SHORT;
    } else {
      this.flags = valueFlags;
    }

    this.flags |= 0;
  }

  public override getType(): PrimitiveType {
    switch (this.flags) {
      case PrimitiveType.FLAG_BOOLEAN:
        return PrimitiveType.TYPE_BOOLEAN;
      case PrimitiveType.FLAG_CHAR:
        return PrimitiveType.TYPE_CHAR;
      case PrimitiveType.FLAG_FLOAT:
        return PrimitiveType.TYPE_FLOAT;
      case PrimitiveType.FLAG_DOUBLE:
        return PrimitiveType.TYPE_DOUBLE;
      case PrimitiveType.FLAG_BYTE:
        return PrimitiveType.TYPE_BYTE;
      case PrimitiveType.FLAG_SHORT:
        return PrimitiveType.TYPE_SHORT;
      case PrimitiveType.FLAG_INT:
        return PrimitiveType.TYPE_INT;
      case PrimitiveType.FLAG_LONG:
        return PrimitiveType.TYPE_LONG;
      case PrimitiveType.FLAG_VOID:
        return PrimitiveType.TYPE_VOID;
    }

    if (
      this.flags ===
      (PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_INT)
    ) {
      return PrimitiveType.MAYBE_CHAR_TYPE;
    }
    if (
      this.flags ===
      (PrimitiveType.FLAG_CHAR |
        PrimitiveType.FLAG_SHORT |
        PrimitiveType.FLAG_INT)
    ) {
      return PrimitiveType.MAYBE_SHORT_TYPE;
    }
    if (
      this.flags ===
      (PrimitiveType.FLAG_BYTE |
        PrimitiveType.FLAG_CHAR |
        PrimitiveType.FLAG_SHORT |
        PrimitiveType.FLAG_INT)
    ) {
      return PrimitiveType.MAYBE_BYTE_TYPE;
    }
    if (
      this.flags ===
      (PrimitiveType.FLAG_BOOLEAN |
        PrimitiveType.FLAG_BYTE |
        PrimitiveType.FLAG_CHAR |
        PrimitiveType.FLAG_SHORT |
        PrimitiveType.FLAG_INT)
    ) {
      return PrimitiveType.MAYBE_BOOLEAN_TYPE;
    }
    if (
      this.flags ===
      (PrimitiveType.FLAG_BYTE |
        PrimitiveType.FLAG_SHORT |
        PrimitiveType.FLAG_INT)
    ) {
      return PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE;
    }
    if (
      this.flags ===
      (PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT)
    ) {
      return PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE;
    }
    if (
      this.flags ===
      (PrimitiveType.FLAG_BOOLEAN |
        PrimitiveType.FLAG_BYTE |
        PrimitiveType.FLAG_SHORT |
        PrimitiveType.FLAG_INT)
    ) {
      return PrimitiveType.MAYBE_NEGATIVE_BOOLEAN_TYPE;
    }

    return PrimitiveType.TYPE_INT;
  }

  public override getDimension(): number {
    return 0;
  }

  public setType(type: PrimitiveType): void {
    this.flags = type.getFlags() | 0;
  }

  public override accept(
    visitor: LocalVariableVisitor<unknown, unknown, PrimitiveLocalVariable>,
  ): void {
    visitor.visitPrimitiveLocalVariable(this);
  }

  public override toString(): string {
    let text = "PrimitiveLocalVariable{";

    if ((this.flags & PrimitiveType.FLAG_BOOLEAN) !== 0) text += "boolean ";
    if ((this.flags & PrimitiveType.FLAG_CHAR) !== 0) text += "char ";
    if ((this.flags & PrimitiveType.FLAG_FLOAT) !== 0) text += "float ";
    if ((this.flags & PrimitiveType.FLAG_DOUBLE) !== 0) text += "double ";
    if ((this.flags & PrimitiveType.FLAG_BYTE) !== 0) text += "byte ";
    if ((this.flags & PrimitiveType.FLAG_SHORT) !== 0) text += "short ";
    if ((this.flags & PrimitiveType.FLAG_INT) !== 0) text += "int ";
    if ((this.flags & PrimitiveType.FLAG_LONG) !== 0) text += "long ";
    if ((this.flags & PrimitiveType.FLAG_VOID) !== 0) text += "void ";

    text += `${String(this.name)}, index=${this.index}`;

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
    if (value instanceof AbstractLocalVariable) {
      if (!value.isPrimitiveLocalVariable()) {
        return false;
      }

      let variableFlags = requirePrimitiveLocalVariable(value).flags;
      const type = PrimitiveTypeUtil.getPrimitiveTypeFromFlags(variableFlags);

      if (type !== null) {
        variableFlags = type.getRightFlags();
      }

      return (this.flags & variableFlags) !== 0;
    }

    if (value.getDimension() === 0 && value.isPrimitiveType()) {
      return (this.flags & requirePrimitiveType(value).getRightFlags()) !== 0;
    }

    return false;
  }

  public override typeOnRight(
    typeBounds: Map<string, BaseType>,
    type: Type,
  ): void {
    if (type.isPrimitiveType()) {
      const rightFlags = requirePrimitiveType(type).getRightFlags();

      if ((this.flags & rightFlags) !== 0) {
        const old = this.flags;
        this.flags &= rightFlags;

        if (old !== this.flags) {
          this.fireChangeEvent(typeBounds);
        }
      }
    }
  }

  public override typeOnLeft(
    typeBounds: Map<string, BaseType>,
    type: Type,
  ): void {
    if (type.isPrimitiveType()) {
      const leftFlags = requirePrimitiveType(type).getLeftFlags();

      if ((this.flags & leftFlags) !== 0) {
        const old = this.flags;
        this.flags &= leftFlags;

        if (old !== this.flags) {
          this.fireChangeEvent(typeBounds);
        }
      }
    }
  }

  public override variableOnRight(
    typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void {
    this.addVariableOnRight(variable);

    const primitiveVariable = requirePrimitiveLocalVariable(variable);
    const old = this.flags;
    let variableFlags = primitiveVariable.flags;
    const type = PrimitiveTypeUtil.getPrimitiveTypeFromFlags(variableFlags);

    if (type !== null) {
      variableFlags = type.getRightFlags();
    }

    this.flags &= variableFlags;

    if (old !== this.flags) {
      this.fireChangeEvent(typeBounds);
    }
  }

  public override variableOnLeft(
    typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void {
    this.addVariableOnLeft(variable);

    const primitiveVariable = requirePrimitiveLocalVariable(variable);
    const old = this.flags;
    let variableFlags = primitiveVariable.flags;
    const type = PrimitiveTypeUtil.getPrimitiveTypeFromFlags(variableFlags);

    if (type !== null) {
      variableFlags = type.getLeftFlags();
    }

    this.flags &= variableFlags;

    if (old !== this.flags) {
      this.fireChangeEvent(typeBounds);
    }
  }

  public override isPrimitiveLocalVariable(): boolean {
    return true;
  }
}
