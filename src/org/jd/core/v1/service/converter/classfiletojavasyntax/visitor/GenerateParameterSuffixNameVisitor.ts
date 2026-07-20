/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractNopTypeArgumentVisitor } from "../../../../model/javasyntax/type/AbstractNopTypeArgumentVisitor.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class GenerateParameterSuffixNameVisitor extends AbstractNopTypeArgumentVisitor {
  protected suffix: string | null = null;

  public getSuffix(): string | null {
    return this.suffix;
  }

  public override visitPrimitiveType(type: PrimitiveType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    switch (type.getJavaPrimitiveFlags()) {
      case PrimitiveType.FLAG_BYTE:
        this.suffix = "Byte";
        break;
      case PrimitiveType.FLAG_CHAR:
        this.suffix = "Char";
        break;
      case PrimitiveType.FLAG_DOUBLE:
        this.suffix = "Double";
        break;
      case PrimitiveType.FLAG_FLOAT:
        this.suffix = "Float";
        break;
      case PrimitiveType.FLAG_INT:
        this.suffix = "Int";
        break;
      case PrimitiveType.FLAG_LONG:
        this.suffix = "Long";
        break;
      case PrimitiveType.FLAG_SHORT:
        this.suffix = "Short";
        break;
      case PrimitiveType.FLAG_BOOLEAN:
        this.suffix = "Boolean";
        break;
      default:
        break;
    }
  }

  public override visitObjectType(type: ObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    this.suffix = type.getName();
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    this.suffix = type.getName();
  }

  public override visitGenericType(type: GenericType): void {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    this.suffix = type.getName();
  }
}
