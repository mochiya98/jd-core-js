/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ArrayVariableInitializer } from "../../../../model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { ExpressionVariableInitializer } from "../../../../model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import type { VariableInitializer } from "../../../../model/javasyntax/declaration/VariableInitializer.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import { NewInitializedArray } from "../../../../model/javasyntax/expression/NewInitializedArray.ts";
import { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import type { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { JavaListIterator } from "../../../../util/DefaultList.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.NewArrayMaker. */
export class NewArrayMaker {
  protected static readonly EMPTY_ARRAY = new ArrayVariableInitializer(
    PrimitiveType.TYPE_VOID,
  );

  public static make(statements: Statements, newArray: Expression): Expression {
    const sourceStatements = requireJavaReference(statements);

    if (!sourceStatements.isEmpty()) {
      const statement = requireJavaReference(sourceStatements.getLast());
      const statementExpression = requireJavaReference(statement.getExpression());
      const arrayExpression = requireJavaReference(
        statementExpression.getLeftExpression(),
      );

      if (
        arrayExpression.getExpression() === newArray &&
        requireJavaReference(arrayExpression.getIndex()).isIntegerConstantExpression()
      ) {
        const requiredNewArray = requireJavaReference(newArray);
        return new NewInitializedArray(
          requiredNewArray.getLineNumber(),
          requiredNewArray.getType(),
          NewArrayMaker.createVariableInitializer(
            sourceStatements.listIterator(sourceStatements.size()),
            requiredNewArray,
          ),
        );
      }
    }

    return newArray;
  }

  protected static createVariableInitializer(
    iterator: JavaListIterator<Statement>,
    newArray: Expression,
  ): ArrayVariableInitializer {
    const sourceIterator = requireJavaReference(iterator);
    const statement = sourceIterator.previous();

    sourceIterator.remove();

    let type = requireJavaReference(newArray).getType();
    const binaryExpression = requireJavaReference(
      requireJavaReference(statement).getExpression(),
    );
    const requiredType = requireJavaReference(type);
    const array = new ArrayVariableInitializer(
      requiredType.createType((requiredType.getDimension() - 1) | 0),
    );
    const leftExpression = requireJavaReference(
      binaryExpression.getLeftExpression(),
    );
    let index = requireJavaReference(leftExpression.getIndex()).getIntegerValue();

    array.add(
      new ExpressionVariableInitializer(binaryExpression.getRightExpression()),
    );

    while (sourceIterator.hasPrevious()) {
      const previousStatement = sourceIterator.previous();
      const previousBinaryExpression = requireJavaReference(
        requireJavaReference(previousStatement).getExpression(),
      );
      const previousLeftExpression = requireJavaReference(
        previousBinaryExpression.getLeftExpression(),
      );

      if (previousLeftExpression.isArrayExpression()) {
        const nestedArrayExpression = previousLeftExpression;

        if (
          requireJavaReference(
            nestedArrayExpression.getIndex(),
          ).isIntegerConstantExpression()
        ) {
          if (nestedArrayExpression.getExpression() === newArray) {
            index = requireJavaReference(
              nestedArrayExpression.getIndex(),
            ).getIntegerValue();
            array.add(
              new ExpressionVariableInitializer(
                previousBinaryExpression.getRightExpression(),
              ),
            );
            sourceIterator.remove();
            continue;
          } else if (
            requireJavaReference(
              nestedArrayExpression.getExpression(),
            ).isNewArray()
          ) {
            const lastInitializer = requireJavaReference(array.getLast());
            const lastExpression = requireJavaReference(
              lastInitializer.getExpression() as Expression | null,
            );

            if (
              lastExpression.isNewArray() &&
              nestedArrayExpression.getExpression() === lastExpression
            ) {
              array.removeLast();
              sourceIterator.next();
              array.add(
                NewArrayMaker.createVariableInitializer(sourceIterator, lastExpression),
              );
              continue;
            }
          }
        }
      }

      sourceIterator.next();
      break;
    }

    const initializerIterator = array.listIterator();

    while (initializerIterator.hasNext()) {
      const initializer = requireJavaReference(initializerIterator.next());
      const expression = requireJavaReference(
        initializer.getExpression() as Expression | null,
      );

      if (expression.isNewArray()) {
        const dimensionExpressionList = requireJavaReference(
          expression.getDimensionExpressionList() as BaseExpression | null,
        );

        if (
          dimensionExpressionList.isIntegerConstantExpression() &&
          dimensionExpressionList.getIntegerValue() === 0
        ) {
          const expressionType = requireJavaReference(expression.getType());

          if (
            requireJavaReference(type).getDimension() ===
              ((expressionType.getDimension() + 1) | 0) &&
            requireJavaReference(type).getDescriptor().length ===
              expressionType.getDescriptor().length + 1 &&
            requireJavaReference(type)
              .getDescriptor()
              .endsWith(expressionType.getDescriptor())
          ) {
            initializerIterator.set(
              NewArrayMaker.EMPTY_ARRAY as VariableInitializer,
            );
          }
        }
      }
    }

    if (index > 0) {
      const currentType = requireJavaReference(type);
      type = currentType.createType((currentType.getDimension() - 1) | 0);
      const paddingType = requireJavaReference(type);
      let paddingInitializer: ExpressionVariableInitializer;

      if (paddingType.getDimension() === 0 && paddingType.isPrimitiveType()) {
        paddingInitializer = new ExpressionVariableInitializer(
          new IntegerConstantExpression(paddingType, 0),
        );
      } else {
        paddingInitializer = new ExpressionVariableInitializer(
          new NullExpression(paddingType),
        );
      }

      while (index-- > 0) {
        array.add(paddingInitializer);
      }
    }

    NewArrayMaker.reverse(array);

    return array;
  }

  private static reverse(array: ArrayVariableInitializer): void {
    for (
      let left = 0, right = array.size() - 1;
      left < right;
      left++, right--
    ) {
      const leftValue = array.get(left);
      array.set(left, array.get(right));
      array.set(right, leftValue);
    }
  }
}
