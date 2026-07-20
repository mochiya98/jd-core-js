/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { EnumConstantReferenceExpression } from "../../../../model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import { StringConstantExpression } from "../../../../model/javasyntax/expression/StringConstantExpression.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import {
  SwitchStatement,
  SwitchStatementExpressionLabel,
  SwitchStatementLabelBlock,
  SwitchStatementMultiLabelsBlock,
} from "../../../../model/javasyntax/statement/SwitchStatement.ts";
import type { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { JavaIterator } from "../../../../util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";
import type { LocalVariableMaker } from "./LocalVariableMaker.ts";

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

function castNullable<T>(
  value: unknown,
  constructor: abstract new (...args: never[]) => T,
): T | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (!(value instanceof constructor)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castSwitchStatement(value: unknown): SwitchStatement | null {
  return castNullable(value, SwitchStatement);
}

function castClassFileLocalVariableReferenceExpression(
  value: unknown,
): ClassFileLocalVariableReferenceExpression | null {
  return castNullable(value, ClassFileLocalVariableReferenceExpression);
}

function castMethodInvocationExpression(
  value: unknown,
): MethodInvocationExpression | null {
  return castNullable(value, MethodInvocationExpression);
}

function castIntegerConstantExpression(
  value: unknown,
): IntegerConstantExpression | null {
  return castNullable(value, IntegerConstantExpression);
}

function castFieldReferenceExpression(
  value: unknown,
): FieldReferenceExpression | null {
  return castNullable(value, FieldReferenceExpression);
}

function castSwitchStatementLabelBlock(
  value: unknown,
): SwitchStatementLabelBlock | null {
  return castNullable(value, SwitchStatementLabelBlock);
}

function castSwitchStatementMultiLabelsBlock(
  value: unknown,
): SwitchStatementMultiLabelsBlock | null {
  return castNullable(value, SwitchStatementMultiLabelsBlock);
}

function castSwitchStatementExpressionLabel(
  value: unknown,
): SwitchStatementExpressionLabel | null {
  return castNullable(value, SwitchStatementExpressionLabel);
}

function castClassFileBodyDeclaration(
  value: unknown,
): ClassFileBodyDeclaration | null {
  return castNullable(value, ClassFileBodyDeclaration);
}

function castObjectType(value: unknown): ObjectType | null {
  return castNullable(value, ObjectType);
}

function javaStringEquals(
  left: string | null,
  right: string | null,
): boolean {
  return requireJavaReference(left) === right;
}

function mapGet<K, V>(map: Map<K, V | null>, key: K): V | null {
  return map.get(key) ?? null;
}

export class SwitchStatementMaker {
  protected static readonly MINUS_ONE = -1;

  public static makeSwitchString(
    localVariableMaker: LocalVariableMaker | null,
    statements: Statements,
    switchStatement: SwitchStatement,
  ): void {
    const checkedStatements = requireJavaReference(statements);
    const size = checkedStatements.size();
    const previousSwitchStatement = requireJavaReference(
      castSwitchStatement(checkedStatements.get(size - 2)),
    );
    const previousCondition = requireJavaReference(
      previousSwitchStatement.getCondition(),
    );
    const currentCondition = requireJavaReference(
      requireJavaReference(switchStatement).getCondition(),
    );

    if (
      previousCondition.getLineNumber() === currentCondition.getLineNumber() &&
      previousCondition.isMethodInvocationExpression()
    ) {
      let expression: Expression = previousCondition;

      if (expression.isMethodInvocationExpression()) {
        expression = requireJavaReference(expression.getExpression());

        if (expression.isLocalVariableReferenceExpression()) {
          const syntheticLV1 = requireJavaReference(
            castClassFileLocalVariableReferenceExpression(expression),
          ).getLocalVariable();
          expression = requireJavaReference(
            requireJavaReference(
              checkedStatements.get(size - 4),
            ).getExpression(),
          ).getLeftExpression();

          if (requireJavaReference(expression).isLocalVariableReferenceExpression()) {
            const lv2 = requireJavaReference(
              castClassFileLocalVariableReferenceExpression(expression),
            ).getLocalVariable();

            if (requireJavaReference(syntheticLV1) === lv2) {
              expression = requireJavaReference(
                checkedStatements.get(size - 3),
              ).getExpression();

              if (requireJavaReference(expression).isBinaryOperatorExpression()) {
                const binaryExpression = expression;
                expression = requireJavaReference(
                  binaryExpression.getRightExpression(),
                );

                if (
                  expression.isIntegerConstantExpression() &&
                  requireJavaReference(
                    castIntegerConstantExpression(expression),
                  ).getIntegerValue() === SwitchStatementMaker.MINUS_ONE
                ) {
                  expression = currentCondition;

                  if (expression.isLocalVariableReferenceExpression()) {
                    const syntheticLV2 = requireJavaReference(
                      castClassFileLocalVariableReferenceExpression(expression),
                    ).getLocalVariable();
                    const leftLocalVariable = requireJavaReference(
                      castClassFileLocalVariableReferenceExpression(
                        binaryExpression.getLeftExpression(),
                      ),
                    ).getLocalVariable();

                    if (requireJavaReference(syntheticLV2) === leftLocalVariable) {
                      const methodInvocation = requireJavaReference(
                        castMethodInvocationExpression(previousCondition),
                      );

                      if (
                        javaStringEquals(methodInvocation.getName(), "hashCode") &&
                        javaStringEquals(methodInvocation.getDescriptor(), "()I")
                      ) {
                        const map = new Map<number, string | null>();

                        for (const nullableBlock of requireJavaReference(
                          previousSwitchStatement.getBlocks(),
                        )) {
                          const block = requireJavaReference(nullableBlock);
                          const blockStatements = block.getStatements();

                          for (const nullableStatement of requireJavaReference(
                            blockStatements,
                          )) {
                            const statement = requireJavaReference(nullableStatement);

                            if (!statement.isIfStatement()) {
                              break;
                            }

                            expression = statement.getCondition();

                            if (
                              !requireJavaReference(expression).isMethodInvocationExpression()
                            ) {
                              break;
                            }

                            expression = requireJavaReference(
                              requireJavaReference(expression.getParameters()).getFirst(),
                            );

                            if (!expression.isStringConstantExpression()) {
                              break;
                            }

                            const string = expression.getStringValue() as string | null;
                            expression = requireJavaReference(
                              requireJavaReference(
                                requireJavaReference(statement.getStatements()).getFirst(),
                              ).getExpression(),
                            ).getRightExpression();

                            if (
                              !requireJavaReference(expression).isIntegerConstantExpression()
                            ) {
                              break;
                            }

                            const index = requireJavaReference(
                              castIntegerConstantExpression(expression),
                            ).getIntegerValue();
                            map.set(index, string);
                          }
                        }

                        SwitchStatementMaker.replaceStringLabels(
                          requireJavaReference(switchStatement),
                          map,
                        );

                        expression = requireJavaReference(
                          checkedStatements.get(size - 4),
                        ).getExpression();

                        if (
                          requireJavaReference(expression).isBinaryOperatorExpression()
                        ) {
                          switchStatement.setCondition(
                            expression.getRightExpression(),
                          );

                          for (let index = size - 2; index >= size - 4; index--) {
                            checkedStatements.remove(index);
                          }

                          const checkedLocalVariableMaker = requireJavaReference(
                            localVariableMaker,
                          );
                          checkedLocalVariableMaker.removeLocalVariable(syntheticLV1);
                          checkedLocalVariableMaker.removeLocalVariable(syntheticLV2);
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  public static makeSwitchEnum(
    bodyDeclaration: ClassFileBodyDeclaration,
    switchStatement: SwitchStatement,
  ): void {
    let expression = requireJavaReference(
      requireJavaReference(switchStatement).getCondition(),
    ).getExpression();

    if (requireJavaReference(expression).isFieldReferenceExpression()) {
      const fieldReference = requireJavaReference(
        castFieldReferenceExpression(expression),
      );

      if (
        javaStringEquals(fieldReference.getDescriptor(), "[I") &&
        requireJavaReference(fieldReference.getName()).startsWith("$SwitchMap$")
      ) {
        const syntheticClassDeclaration = requireJavaReference(
          bodyDeclaration,
        ).getInnerTypeDeclaration(fieldReference.getInternalTypeName());

        if (syntheticClassDeclaration !== null) {
          const syntheticBody = requireJavaReference(
            castClassFileBodyDeclaration(
              syntheticClassDeclaration.getBodyDeclaration(),
            ),
          );
          const methodDeclarations = requireJavaReference(
            syntheticBody.getMethodDeclarations(),
          );
          const statements = requireJavaReference(
            methodDeclarations.get(0),
          ).getStatements();
          SwitchStatementMaker.updateSwitchStatement(
            switchStatement,
            SwitchStatementMaker.searchSwitchMap(
              fieldReference,
              requireJavaReference(statements).getList().iterator(),
            ),
          );
        }
      }
    } else if (expression.isMethodInvocationExpression()) {
      const methodInvocation = requireJavaReference(
        castMethodInvocationExpression(expression),
      );
      const methodName = methodInvocation.getName() as string | null;

      if (
        javaStringEquals(methodInvocation.getDescriptor(), "()[I") &&
        requireJavaReference(methodName).startsWith("$SWITCH_TABLE$")
      ) {
        for (const nullableDeclaration of requireJavaReference(
          requireJavaReference(bodyDeclaration).getMethodDeclarations(),
        )) {
          const declaration = requireJavaReference(
            nullableDeclaration,
          ) as ClassFileConstructorOrMethodDeclaration;
          const method = requireJavaReference(declaration.getMethod());

          if (javaStringEquals(method.getName(), methodName)) {
            const statements = requireJavaReference(
              declaration.getStatements(),
            ).getList();
            SwitchStatementMaker.updateSwitchStatement(
              switchStatement,
              statements.listIterator(3),
            );
            break;
          }
        }
      }
    }
  }

  protected static searchSwitchMap(
    fieldReference: FieldReferenceExpression,
    iterator: JavaIterator<Statement>,
  ): JavaIterator<Statement> {
    const name = requireJavaReference(fieldReference).getName() as string | null;
    const checkedIterator = requireJavaReference(iterator);

    while (checkedIterator.hasNext()) {
      const expression = requireJavaReference(
        requireJavaReference(checkedIterator.next()).getExpression(),
      ).getLeftExpression();

      if (
        requireJavaReference(expression).isFieldReferenceExpression() &&
        javaStringEquals(name, expression.getName())
      ) {
        return checkedIterator;
      }
    }

    return checkedIterator;
  }

  protected static updateSwitchStatement(
    switchStatement: SwitchStatement,
    iterator: JavaIterator<Statement>,
  ): void {
    const map = new Map<number, string | null>();
    const checkedIterator = requireJavaReference(iterator);

    while (checkedIterator.hasNext()) {
      const statement = requireJavaReference(checkedIterator.next());

      if (!statement.isTryStatement()) {
        break;
      }

      const statements = statement.getTryStatements();

      if (!requireJavaReference(statements).isList()) {
        break;
      }

      let expression = requireJavaReference(
        requireJavaReference(statements).getFirst(),
      ).getExpression();

      if (!requireJavaReference(expression).isBinaryOperatorExpression()) {
        break;
      }

      const binaryExpression = expression;
      expression = binaryExpression.getRightExpression();

      if (!requireJavaReference(expression).isIntegerConstantExpression()) {
        break;
      }

      const index = requireJavaReference(
        castIntegerConstantExpression(expression),
      ).getIntegerValue();
      expression = binaryExpression.getLeftExpression();

      if (!requireJavaReference(expression).isArrayExpression()) {
        break;
      }

      expression = expression.getIndex();

      if (!requireJavaReference(expression).isMethodInvocationExpression()) {
        break;
      }

      expression = expression.getExpression();

      if (!requireJavaReference(expression).isFieldReferenceExpression()) {
        break;
      }

      const name = requireJavaReference(
        castFieldReferenceExpression(expression),
      ).getName() as string | null;
      map.set(index, name);
    }

    const condition = requireJavaReference(
      requireJavaReference(switchStatement).getCondition(),
    );
    const expression = requireJavaReference(
      requireJavaReference(condition.getIndex()).getExpression(),
    );
    const type = castObjectType(expression.getType());

    SwitchStatementMaker.replaceEnumLabels(switchStatement, map, type);
    switchStatement.setCondition(expression);
  }

  private static replaceStringLabels(
    switchStatement: SwitchStatement,
    map: Map<number, string | null>,
  ): void {
    for (const nullableBlock of requireJavaReference(
      switchStatement.getBlocks(),
    )) {
      const block = requireJavaReference(nullableBlock);

      if (block.isSwitchStatementLabelBlock()) {
        const labelBlock = requireJavaReference(
          castSwitchStatementLabelBlock(block),
        );
        const label = labelBlock.getLabel();

        if (label !== SwitchStatement.DEFAULT_LABEL) {
          SwitchStatementMaker.replaceStringLabel(label, map);
        }
      } else if (block.isSwitchStatementMultiLabelsBlock()) {
        const multiLabelsBlock = requireJavaReference(
          castSwitchStatementMultiLabelsBlock(block),
        );

        for (const nullableLabel of requireJavaReference(
          multiLabelsBlock.getLabels(),
        )) {
          const label = requireJavaReference(nullableLabel);

          if (label !== SwitchStatement.DEFAULT_LABEL) {
            SwitchStatementMaker.replaceStringLabel(label, map);
          }
        }
      }
    }
  }

  private static replaceStringLabel(
    label: Statement,
    map: Map<number, string | null>,
  ): void {
    const expressionLabel = requireJavaReference(
      castSwitchStatementExpressionLabel(label),
    );
    const integerExpression = requireJavaReference(
      castIntegerConstantExpression(expressionLabel.getExpression()),
    );
    expressionLabel.setExpression(
      new StringConstantExpression(
        integerExpression.getLineNumber(),
        mapGet(map, integerExpression.getIntegerValue()) as string,
      ),
    );
  }

  private static replaceEnumLabels(
    switchStatement: SwitchStatement,
    map: Map<number, string | null>,
    type: ObjectType | null,
  ): void {
    for (const nullableBlock of requireJavaReference(
      switchStatement.getBlocks(),
    )) {
      const block = requireJavaReference(nullableBlock);

      if (block.isSwitchStatementLabelBlock()) {
        const labelBlock = requireJavaReference(
          castSwitchStatementLabelBlock(block),
        );
        const label = labelBlock.getLabel();

        if (label !== SwitchStatement.DEFAULT_LABEL) {
          SwitchStatementMaker.replaceEnumLabel(label, map, type);
        }
      } else if (block.isSwitchStatementMultiLabelsBlock()) {
        const multiLabelsBlock = requireJavaReference(
          castSwitchStatementMultiLabelsBlock(block),
        );

        for (const nullableLabel of requireJavaReference(
          multiLabelsBlock.getLabels(),
        )) {
          const label = requireJavaReference(nullableLabel);

          if (label !== SwitchStatement.DEFAULT_LABEL) {
            SwitchStatementMaker.replaceEnumLabel(label, map, type);
          }
        }
      }
    }
  }

  private static replaceEnumLabel(
    label: Statement,
    map: Map<number, string | null>,
    type: ObjectType | null,
  ): void {
    const expressionLabel = requireJavaReference(
      castSwitchStatementExpressionLabel(label),
    );
    const integerExpression = requireJavaReference(
      castIntegerConstantExpression(expressionLabel.getExpression()),
    );
    expressionLabel.setExpression(
      new EnumConstantReferenceExpression(
        integerExpression.getLineNumber(),
        type as ObjectType,
        mapGet(map, integerExpression.getIntegerValue()) as string,
      ),
    );
  }
}
