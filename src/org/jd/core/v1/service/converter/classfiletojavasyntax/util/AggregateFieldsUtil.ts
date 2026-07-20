/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseFieldDeclarator } from "../../../../model/javasyntax/declaration/BaseFieldDeclarator.ts";
import { FieldDeclarators } from "../../../../model/javasyntax/declaration/FieldDeclarators.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { DefaultList } from "../../../../util/DefaultList.ts";
import type { ClassFileFieldDeclaration } from "../model/javasyntax/declaration/ClassFileFieldDeclaration.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireField(
  field: ClassFileFieldDeclaration | null | undefined,
): ClassFileFieldDeclaration {
  if (field === null || field === undefined) {
    throw javaError("NullPointerException");
  }

  return field;
}

function requireBaseFieldDeclarator(
  fieldDeclarator: BaseFieldDeclarator | null | undefined,
): BaseFieldDeclarator {
  if (fieldDeclarator === null || fieldDeclarator === undefined) {
    throw javaError("NullPointerException");
  }

  return fieldDeclarator;
}

function javaRequiredEquals(left: Type | null, right: Type | null): boolean {
  if (left === null || left === undefined) {
    throw javaError("NullPointerException");
  }

  const equals = (left as Type & { equals?: unknown }).equals;
  if (typeof equals === "function") {
    return Boolean(equals.call(left, right));
  }

  return left === right;
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.AggregateFieldsUtil. */
export class AggregateFieldsUtil {
  public static aggregate(
    fields: DefaultList<ClassFileFieldDeclaration | null> | null,
  ): void {
    if (fields === null) {
      return;
    }

    let size = fields.size();

    if (size <= 1) {
      return;
    }

    let firstIndex = 0;
    let lastIndex = 0;
    let firstField = fields.get(0);

    for (let index = 1; index < size; index++) {
      const field = fields.get(index);
      const nonNullFirstField = requireField(firstField);

      if (
        nonNullFirstField.getFirstLineNumber() === 0 ||
        nonNullFirstField.getFlags() !== requireField(field).getFlags() ||
        !javaRequiredEquals(
          nonNullFirstField.getType(),
          requireField(field).getType(),
        )
      ) {
        firstField = field;
        firstIndex = lastIndex = index;
      } else {
        const lineNumber = requireField(field).getFirstLineNumber();

        if (lineNumber > 0) {
          if (lineNumber === nonNullFirstField.getFirstLineNumber()) {
            lastIndex = index;
          } else {
            AggregateFieldsUtil.aggregateRange(
              fields,
              firstField,
              firstIndex,
              lastIndex,
            );

            const length = lastIndex - firstIndex;
            index -= length;
            size -= length;

            firstField = field;
            firstIndex = lastIndex = index;
          }
        }
      }
    }

    AggregateFieldsUtil.aggregateRange(
      fields,
      firstField,
      firstIndex,
      lastIndex,
    );
  }

  protected static aggregateRange(
    fields: DefaultList<ClassFileFieldDeclaration | null>,
    firstField: ClassFileFieldDeclaration | null,
    firstIndex: number,
    lastIndex: number,
  ): void {
    if (firstIndex >= lastIndex) {
      return;
    }

    const length = lastIndex - firstIndex;
    const declarators = new FieldDeclarators(length);
    let baseFieldDeclarator = requireField(firstField).getFieldDeclarators();

    AggregateFieldsUtil.addDeclarators(declarators, baseFieldDeclarator);

    for (let index = firstIndex + 1; index <= lastIndex; index++) {
      baseFieldDeclarator = requireField(fields.get(index)).getFieldDeclarators();
      AggregateFieldsUtil.addDeclarators(declarators, baseFieldDeclarator);
    }

    requireField(firstField).setFieldDeclarators(declarators);

    for (let count = 0; count < length; count++) {
      fields.remove(firstIndex + 1);
    }
  }

  private static addDeclarators(
    declarators: FieldDeclarators,
    baseFieldDeclarator: BaseFieldDeclarator,
  ): void {
    const nonNullBaseFieldDeclarator =
      requireBaseFieldDeclarator(baseFieldDeclarator);

    if (nonNullBaseFieldDeclarator.isList()) {
      declarators.addAll(nonNullBaseFieldDeclarator.getList());
    } else {
      declarators.add(nonNullBaseFieldDeclarator.getFirst());
    }
  }
}
