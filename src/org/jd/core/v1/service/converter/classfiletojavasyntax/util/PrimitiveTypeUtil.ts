/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function javaStringCharAt(value: string, index: number): string {
  if (value === null || value === undefined) {
    throw javaError(
      "NullPointerException",
      'Cannot invoke "String.charAt(int)" because "<parameter1>" is null',
    );
  }

  if (index < 0 || index >= value.length) {
    throw javaError(
      "StringIndexOutOfBoundsException",
      `Index ${index} out of bounds for length ${value.length}`,
    );
  }

  return value.charAt(index);
}

export class PrimitiveTypeUtil {
  public static getPrimitiveTypeFromDescriptor(
    descriptor: string,
  ): Type | null {
    let dimension = 0;

    while (javaStringCharAt(descriptor, dimension) === "[") {
      dimension++;
    }

    if (dimension === 0) {
      return PrimitiveType.getPrimitiveType(
        javaStringCharAt(descriptor, dimension),
      );
    }

    return new ObjectType(descriptor.substring(dimension), dimension);
  }

  public static getPrimitiveTypeFromValue(value: number): PrimitiveType {
    const javaValue = value | 0;

    if (javaValue >= 0) {
      if (javaValue <= 1) return PrimitiveType.MAYBE_BOOLEAN_TYPE;
      if (javaValue <= 127) return PrimitiveType.MAYBE_BYTE_TYPE;
      if (javaValue <= 32767) return PrimitiveType.MAYBE_SHORT_TYPE;
      if (javaValue <= 65535) return PrimitiveType.MAYBE_CHAR_TYPE;
    } else {
      if (javaValue >= -128) return PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE;
      if (javaValue >= -32768) return PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE;
    }

    return PrimitiveType.MAYBE_INT_TYPE;
  }

  public static getCommonPrimitiveType(
    primitiveType1: PrimitiveType,
    primitiveType2: PrimitiveType,
  ): PrimitiveType | null {
    if (primitiveType1 === null || primitiveType1 === undefined) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "org.jd.core.v1.model.javasyntax.type.PrimitiveType.getFlags()" because "<parameter1>" is null',
      );
    }

    const flags1 = primitiveType1.getFlags();

    if (primitiveType2 === null || primitiveType2 === undefined) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "org.jd.core.v1.model.javasyntax.type.PrimitiveType.getFlags()" because "<parameter2>" is null',
      );
    }

    return PrimitiveTypeUtil.getPrimitiveTypeFromFlags(
      flags1 & primitiveType2.getFlags(),
    );
  }

  public static getPrimitiveTypeFromFlags(
    flags: number,
  ): PrimitiveType | null {
    const javaFlags = flags | 0;

    switch (javaFlags) {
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
      default:
        if (javaFlags === (PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_INT)) {
          return PrimitiveType.MAYBE_CHAR_TYPE;
        }
        if (
          javaFlags ===
          (PrimitiveType.FLAG_CHAR |
            PrimitiveType.FLAG_SHORT |
            PrimitiveType.FLAG_INT)
        ) {
          return PrimitiveType.MAYBE_SHORT_TYPE;
        }
        if (
          javaFlags ===
          (PrimitiveType.FLAG_BYTE |
            PrimitiveType.FLAG_CHAR |
            PrimitiveType.FLAG_SHORT |
            PrimitiveType.FLAG_INT)
        ) {
          return PrimitiveType.MAYBE_BYTE_TYPE;
        }
        if (
          javaFlags ===
          (PrimitiveType.FLAG_BOOLEAN |
            PrimitiveType.FLAG_BYTE |
            PrimitiveType.FLAG_CHAR |
            PrimitiveType.FLAG_SHORT |
            PrimitiveType.FLAG_INT)
        ) {
          return PrimitiveType.MAYBE_BOOLEAN_TYPE;
        }
        if (
          javaFlags ===
          (PrimitiveType.FLAG_BYTE |
            PrimitiveType.FLAG_SHORT |
            PrimitiveType.FLAG_INT)
        ) {
          return PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE;
        }
        if (
          javaFlags ===
          (PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT)
        ) {
          return PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE;
        }
        if (
          javaFlags ===
          (PrimitiveType.FLAG_BOOLEAN |
            PrimitiveType.FLAG_BYTE |
            PrimitiveType.FLAG_SHORT |
            PrimitiveType.FLAG_INT)
        ) {
          return PrimitiveType.MAYBE_NEGATIVE_BOOLEAN_TYPE;
        }
        return null;
    }
  }

  public static getPrimitiveTypeFromTag(tag: number): Type | null {
    switch (tag | 0) {
      case 4:
        return PrimitiveType.TYPE_BOOLEAN;
      case 5:
        return PrimitiveType.TYPE_CHAR;
      case 6:
        return PrimitiveType.TYPE_FLOAT;
      case 7:
        return PrimitiveType.TYPE_DOUBLE;
      case 8:
        return PrimitiveType.TYPE_BYTE;
      case 9:
        return PrimitiveType.TYPE_SHORT;
      case 10:
        return PrimitiveType.TYPE_INT;
      case 11:
        return PrimitiveType.TYPE_LONG;
      default:
        return null;
    }
  }
}
