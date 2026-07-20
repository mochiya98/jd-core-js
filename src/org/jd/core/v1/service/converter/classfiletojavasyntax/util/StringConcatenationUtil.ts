/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import type { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import { StringConstantExpression } from "../../../../model/javasyntax/expression/StringConstantExpression.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { ClassFileMethodInvocationExpression } from "../model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";

const RECIPE_PARAMETER = "\u0001";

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

function tokenizeRecipe(recipe: string): string[] {
  const source = requireJavaReference(recipe);
  const tokens: string[] = [];
  let literalStart = 0;

  for (let index = 0; index < source.length; index++) {
    if (source.charAt(index) !== RECIPE_PARAMETER) {
      continue;
    }

    if (literalStart < index) {
      tokens.push(source.slice(literalStart, index));
    }
    tokens.push(RECIPE_PARAMETER);
    literalStart = index + 1;
  }

  if (literalStart < source.length) {
    tokens.push(source.slice(literalStart));
  }

  return tokens;
}

export class StringConcatenationUtil {
  public static create(
    expression: Expression,
    lineNumber: number,
    typeName: string,
  ): Expression;
  public static create(recipe: string, parameters: BaseExpression): Expression;
  public static create(parameters: BaseExpression): Expression;
  public static create(
    expressionRecipeOrParameters: Expression | string | BaseExpression,
    lineNumberOrParameters?: number | BaseExpression,
    typeName?: string,
  ): Expression {
    switch (arguments.length) {
      case 3:
        return StringConcatenationUtil.createFromAppendChain(
          expressionRecipeOrParameters as Expression,
          lineNumberOrParameters as number,
          typeName as string,
        );
      case 2:
        return StringConcatenationUtil.createFromRecipe(
          expressionRecipeOrParameters as string,
          lineNumberOrParameters as BaseExpression,
        );
      default:
        return StringConcatenationUtil.createFromParameters(
          expressionRecipeOrParameters as BaseExpression,
        );
    }
  }

  private static createFromAppendChain(
    expression: Expression,
    lineNumber: number,
    typeName: string,
  ): Expression {
    const checkedExpression = requireJavaReference(expression);

    if (checkedExpression.isMethodInvocationExpression()) {
      let methodInvocation = checkedExpression as MethodInvocationExpression;
      const outerParameters = methodInvocation.getParameters() as
        | BaseExpression
        | null;

      if (
        outerParameters !== null &&
        !outerParameters.isList() &&
        methodInvocation.getName() === "append"
      ) {
        let concatenatedStringExpression = outerParameters.getFirst();
        let currentExpression = methodInvocation.getExpression();
        let firstParameterHaveGenericType = false;

        while (currentExpression.isMethodInvocationExpression()) {
          methodInvocation = currentExpression as MethodInvocationExpression;
          const parameters = methodInvocation.getParameters() as
            | BaseExpression
            | null;

          if (
            parameters === null ||
            parameters.isList() ||
            methodInvocation.getName() !== "append"
          ) {
            break;
          }

          firstParameterHaveGenericType = parameters
            .getFirst()
            .getType()
            .isGenericType();
          concatenatedStringExpression = new BinaryOperatorExpression(
            methodInvocation.getLineNumber(),
            ObjectType.TYPE_STRING,
            parameters as unknown as Expression,
            "+",
            concatenatedStringExpression,
            4,
          );
          currentExpression = methodInvocation.getExpression();
        }

        if (currentExpression.isNewExpression()) {
          const internalTypeName = currentExpression.getType().getDescriptor();

          if (
            internalTypeName === "Ljava/lang/StringBuilder;" ||
            internalTypeName === "Ljava/lang/StringBuffer;"
          ) {
            const constructorParameters = currentExpression.getParameters() as
              | BaseExpression
              | null;

            if (constructorParameters === null) {
              if (!firstParameterHaveGenericType) {
                return concatenatedStringExpression;
              }
            } else if (!constructorParameters.isList()) {
              const constructorExpression = constructorParameters.getFirst();

              if (ObjectType.TYPE_STRING.equals(constructorExpression.getType())) {
                return new BinaryOperatorExpression(
                  constructorExpression.getLineNumber(),
                  ObjectType.TYPE_STRING,
                  constructorExpression,
                  "+",
                  concatenatedStringExpression,
                  4,
                );
              }
            }
          }
        }
      }
    }

    return new ClassFileMethodInvocationExpression(
      lineNumber,
      null,
      ObjectType.TYPE_STRING,
      checkedExpression,
      typeName,
      "toString",
      "()Ljava/lang/String;",
      null,
      null,
    );
  }

  private static createFromRecipe(
    recipe: string,
    parameters: BaseExpression,
  ): Expression {
    const tokens = tokenizeRecipe(recipe);

    if (tokens.length === 0) {
      return StringConstantExpression.EMPTY_STRING;
    }

    const firstToken = tokens[0] as string;
    let expression =
      firstToken === RECIPE_PARAMETER
        ? StringConcatenationUtil.createFirstStringConcatenationItem(
            requireJavaReference(parameters).getFirst(),
          )
        : new StringConstantExpression(firstToken);
    const checkedParameters = requireJavaReference(parameters);

    if (checkedParameters.isList()) {
      const list = checkedParameters.getList();
      let parameterIndex = 0;

      for (let tokenIndex = 1; tokenIndex < tokens.length; tokenIndex++) {
        const token = tokens[tokenIndex] as string;
        const item =
          token === RECIPE_PARAMETER
            ? list.get(parameterIndex++)
            : new StringConstantExpression(token);
        expression = new BinaryOperatorExpression(
          expression.getLineNumber(),
          ObjectType.TYPE_STRING,
          expression,
          "+",
          item,
          6,
        );
      }
    } else {
      for (let tokenIndex = 1; tokenIndex < tokens.length; tokenIndex++) {
        const token = tokens[tokenIndex] as string;
        const item =
          token === RECIPE_PARAMETER
            ? checkedParameters.getFirst()
            : new StringConstantExpression(token);
        expression = new BinaryOperatorExpression(
          expression.getLineNumber(),
          ObjectType.TYPE_STRING,
          expression,
          "+",
          item,
          6,
        );
      }
    }

    return expression;
  }

  private static createFromParameters(parameters: BaseExpression): Expression {
    const checkedParameters = requireJavaReference(parameters);

    switch (checkedParameters.size()) {
      case 0:
        return StringConstantExpression.EMPTY_STRING;
      case 1:
        return StringConcatenationUtil.createFirstStringConcatenationItem(
          checkedParameters.getFirst(),
        );
      default: {
        const iterator = checkedParameters.iterator();
        let expression =
          StringConcatenationUtil.createFirstStringConcatenationItem(
            iterator.next(),
          );

        while (iterator.hasNext()) {
          expression = new BinaryOperatorExpression(
            expression.getLineNumber(),
            ObjectType.TYPE_STRING,
            expression,
            "+",
            iterator.next(),
            6,
          );
        }

        return expression;
      }
    }
  }

  private static createFirstStringConcatenationItem(
    expression: Expression,
  ): Expression {
    let checkedExpression = requireJavaReference(expression);

    if (!ObjectType.TYPE_STRING.equals(checkedExpression.getType())) {
      checkedExpression = new BinaryOperatorExpression(
        checkedExpression.getLineNumber(),
        ObjectType.TYPE_STRING,
        StringConstantExpression.EMPTY_STRING,
        "+",
        checkedExpression,
        6,
      );
    }

    return checkedExpression;
  }
}
