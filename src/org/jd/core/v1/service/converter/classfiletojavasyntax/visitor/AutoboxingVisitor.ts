/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { AbstractUpdateExpressionVisitor } from "./AbstractUpdateExpressionVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireValue<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

function castClassFileBodyDeclaration(
  declaration: BodyDeclaration | null | undefined,
): ClassFileBodyDeclaration | null | undefined {
  if (
    declaration !== null &&
    declaration !== undefined &&
    !(declaration instanceof ClassFileBodyDeclaration)
  ) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

export class AutoboxingVisitor extends AbstractUpdateExpressionVisitor {
  protected static readonly VALUEOF_DESCRIPTOR_MAP = new Map<string, string>([
    ["java/lang/Byte", "(B)Ljava/lang/Byte;"],
    ["java/lang/Character", "(C)Ljava/lang/Character;"],
    ["java/lang/Float", "(F)Ljava/lang/Float;"],
    ["java/lang/Integer", "(I)Ljava/lang/Integer;"],
    ["java/lang/Long", "(J)Ljava/lang/Long;"],
    ["java/lang/Short", "(S)Ljava/lang/Short;"],
    ["java/lang/Double", "(D)Ljava/lang/Double;"],
    ["java/lang/Boolean", "(Z)Ljava/lang/Boolean;"],
  ]);

  protected static readonly VALUE_DESCRIPTOR_MAP = new Map<string, string>([
    ["java/lang/Byte", "()B"],
    ["java/lang/Character", "()C"],
    ["java/lang/Float", "()F"],
    ["java/lang/Integer", "()I"],
    ["java/lang/Long", "()J"],
    ["java/lang/Short", "()S"],
    ["java/lang/Double", "()D"],
    ["java/lang/Boolean", "()Z"],
  ]);

  protected static readonly VALUE_METHODNAME_MAP = new Map<string, string>([
    ["java/lang/Byte", "byteValue"],
    ["java/lang/Character", "charValue"],
    ["java/lang/Float", "floatValue"],
    ["java/lang/Integer", "intValue"],
    ["java/lang/Long", "longValue"],
    ["java/lang/Short", "shortValue"],
    ["java/lang/Double", "doubleValue"],
    ["java/lang/Boolean", "booleanValue"],
  ]);

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const classFileBodyDeclaration = requireValue(
      castClassFileBodyDeclaration(declaration),
    );
    const autoBoxingSupported =
      classFileBodyDeclaration.getClassFile().getMajorVersion() >= 49;

    if (autoBoxingSupported) {
      this.safeAccept(declaration.getMemberDeclarations());
    }
  }

  protected override updateExpression(expression: Expression): Expression {
    const nonNullExpression = requireValue(expression);

    if (
      nonNullExpression.isMethodInvocationExpression() &&
      requireValue(nonNullExpression.getInternalTypeName()).startsWith(
        "java/lang/",
      )
    ) {
      const firstParameters =
        nonNullExpression.getParameters() as BaseExpression | null;
      const parameterSize =
        firstParameters === null
          ? 0
          : requireValue(
              nonNullExpression.getParameters() as BaseExpression | null,
            ).size();

      if (
        requireValue(nonNullExpression.getExpression()).isObjectTypeReferenceExpression()
      ) {
        if (
          parameterSize === 1 &&
          requireValue(nonNullExpression.getName()) === "valueOf" &&
          requireValue(nonNullExpression.getDescriptor()) ===
            AutoboxingVisitor.VALUEOF_DESCRIPTOR_MAP.get(
              requireValue(nonNullExpression.getInternalTypeName()),
            )
        ) {
          return requireValue(
            nonNullExpression.getParameters() as BaseExpression | null,
          ).getFirst();
        }
      } else if (
        parameterSize === 0 &&
        requireValue(nonNullExpression.getName()) ===
          AutoboxingVisitor.VALUE_METHODNAME_MAP.get(
            requireValue(nonNullExpression.getInternalTypeName()),
          ) &&
        requireValue(nonNullExpression.getDescriptor()) ===
          AutoboxingVisitor.VALUE_DESCRIPTOR_MAP.get(
            requireValue(nonNullExpression.getInternalTypeName()),
          )
      ) {
        return requireValue(nonNullExpression.getExpression());
      }
    }

    return expression;
  }
}
