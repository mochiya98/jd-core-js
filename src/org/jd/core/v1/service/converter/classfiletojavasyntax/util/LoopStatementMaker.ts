/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import { BooleanExpression } from "../../../../model/javasyntax/expression/BooleanExpression.ts";
import { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import { UNKNOWN_LINE_NUMBER, type Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../../../model/javasyntax/expression/Expressions.ts";
import { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import { PostOperatorExpression } from "../../../../model/javasyntax/expression/PostOperatorExpression.ts";
import { BreakStatement } from "../../../../model/javasyntax/statement/BreakStatement.ts";
import { ContinueStatement } from "../../../../model/javasyntax/statement/ContinueStatement.ts";
import { DoWhileStatement } from "../../../../model/javasyntax/statement/DoWhileStatement.ts";
import { LabelStatement } from "../../../../model/javasyntax/statement/LabelStatement.ts";
import type { BaseStatement } from "../../../../model/javasyntax/statement/BaseStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import type { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import { DiamondTypeArgument } from "../../../../model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { BasicBlock } from "../model/cfg/BasicBlock.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileNewExpression } from "../model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileBreakContinueStatement } from "../model/javasyntax/statement/ClassFileBreakContinueStatement.ts";
import { ClassFileForEachStatement } from "../model/javasyntax/statement/ClassFileForEachStatement.ts";
import { ClassFileForStatement } from "../model/javasyntax/statement/ClassFileForStatement.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";
import { GenericLocalVariable } from "../model/localvariable/GenericLocalVariable.ts";
import { ObjectLocalVariable } from "../model/localvariable/ObjectLocalVariable.ts";
import { ChangeFrameOfLocalVariablesVisitor } from "../visitor/ChangeFrameOfLocalVariablesVisitor.ts";
import { CreateTypeFromTypeArgumentVisitor } from "../visitor/CreateTypeFromTypeArgumentVisitor.ts";
import { RemoveLastContinueStatementVisitor } from "../visitor/RemoveLastContinueStatementVisitor.ts";
import { SearchFirstLineNumberVisitor } from "../visitor/SearchFirstLineNumberVisitor.ts";
import { SearchFromOffsetVisitor } from "../visitor/SearchFromOffsetVisitor.ts";
import { SearchLocalVariableReferenceVisitor } from "../visitor/SearchLocalVariableReferenceVisitor.ts";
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

function castClassFileLocalVariableReferenceExpression(
  value: Expression,
): ClassFileLocalVariableReferenceExpression {
  if (!(value instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castArrayExpression(value: Expression): ArrayExpression {
  if (!(value instanceof ArrayExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castMethodInvocationExpression(
  value: Expression,
): MethodInvocationExpression {
  if (!(value instanceof MethodInvocationExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castClassFileNewExpression(
  value: Expression,
): ClassFileNewExpression {
  if (!(value instanceof ClassFileNewExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castObjectType(value: Type): ObjectType {
  if (!(value instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castGenericType(value: Type): GenericType {
  if (!(value instanceof GenericType)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castObjectLocalVariable(
  value: AbstractLocalVariable,
): ObjectLocalVariable {
  if (!(value instanceof ObjectLocalVariable)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castGenericLocalVariable(
  value: AbstractLocalVariable,
): GenericLocalVariable {
  if (!(value instanceof GenericLocalVariable)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function reverseExpressions(expressions: Expressions): void {
  for (
    let left = 0, right = expressions.size() - 1;
    left < right;
    left++, right--
  ) {
    const leftValue = expressions.get(left);
    expressions.set(left, expressions.get(right));
    expressions.set(right, leftValue);
  }
}

function castClassFileBreakContinueStatement(
  value: unknown,
): ClassFileBreakContinueStatement | null {
  if (value === null) {
    return null;
  }

  if (!(value instanceof ClassFileBreakContinueStatement)) {
    throw javaError("ClassCastException");
  }

  return value;
}

export class LoopStatementMaker {
  protected static readonly REMOVE_LAST_CONTINUE_STATEMENT_VISITOR =
    new RemoveLastContinueStatementVisitor();

  public static makeLoop(
    majorVersion: number,
    typeBounds: Map<string, BaseType>,
    localVariableMaker: LocalVariableMaker,
    loopBasicBlock: BasicBlock,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements,
    jumps: Statements,
  ): Statement;
  public static makeLoop(
    localVariableMaker: LocalVariableMaker,
    loopBasicBlock: BasicBlock,
    statements: Statements,
    subStatements: Statements,
    jumps: Statements,
  ): Statement;
  public static makeLoop(
    majorVersionOrLocalVariableMaker: number | LocalVariableMaker,
    typeBoundsOrLoopBasicBlock: Map<string, BaseType> | BasicBlock,
    localVariableMakerOrStatements: LocalVariableMaker | Statements,
    loopBasicBlockOrSubStatements: BasicBlock | Statements,
    statementsOrJumps: Statements,
    condition?: Expression | null,
    subStatements?: Statements,
    jumps?: Statements,
  ): Statement {
    if (typeof majorVersionOrLocalVariableMaker !== "number") {
      const localVariableMaker = majorVersionOrLocalVariableMaker;
      const loopBasicBlock = typeBoundsOrLoopBasicBlock as BasicBlock;
      const statements = localVariableMakerOrStatements as Statements;
      const checkedSubStatements = requireJavaReference(
        loopBasicBlockOrSubStatements as Statements,
      );

      checkedSubStatements.accept(
        LoopStatementMaker.REMOVE_LAST_CONTINUE_STATEMENT_VISITOR,
      );

      const loop = LoopStatementMaker.makeInfiniteLoop(
        localVariableMaker,
        loopBasicBlock,
        statements,
        checkedSubStatements,
      );
      const checkedLoopBasicBlock = requireJavaReference(loopBasicBlock);
      const continueOffset = requireJavaReference(
        checkedLoopBasicBlock.getSub1(),
      ).getFromOffset();
      let breakOffset = requireJavaReference(
        checkedLoopBasicBlock.getNext(),
      ).getFromOffset();

      if (breakOffset <= 0) {
        breakOffset = checkedLoopBasicBlock.getToOffset();
      }

      return LoopStatementMaker.makeLabels(
        checkedLoopBasicBlock.getIndex(),
        continueOffset,
        breakOffset,
        loop,
        statementsOrJumps,
      );
    }

    const loop = LoopStatementMaker.makeConditionLoop(
      majorVersionOrLocalVariableMaker,
      typeBoundsOrLoopBasicBlock as Map<string, BaseType>,
      localVariableMakerOrStatements as LocalVariableMaker,
      loopBasicBlockOrSubStatements as BasicBlock,
      statementsOrJumps,
      condition as Expression | null,
      subStatements as Statements,
    );
    const checkedLoopBasicBlock = requireJavaReference(
      loopBasicBlockOrSubStatements as BasicBlock,
    );
    const continueOffset = requireJavaReference(
      checkedLoopBasicBlock.getSub1(),
    ).getFromOffset();
    let breakOffset = requireJavaReference(
      checkedLoopBasicBlock.getNext(),
    ).getFromOffset();

    if (breakOffset <= 0) {
      breakOffset = checkedLoopBasicBlock.getToOffset();
    }

    return LoopStatementMaker.makeLabels(
      checkedLoopBasicBlock.getIndex(),
      continueOffset,
      breakOffset,
      loop,
      jumps as Statements,
    );
  }

  protected static makeConditionLoop(
    majorVersion: number,
    typeBounds: Map<string, BaseType>,
    localVariableMaker: LocalVariableMaker,
    loopBasicBlock: BasicBlock,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements,
  ): Statement {
    const checkedSubStatements = requireJavaReference(subStatements);
    checkedSubStatements.accept(
      LoopStatementMaker.REMOVE_LAST_CONTINUE_STATEMENT_VISITOR,
    );

    if (majorVersion >= 49) {
      let statement = LoopStatementMaker.makeForEachArray(
        typeBounds,
        localVariableMaker,
        statements,
        condition,
        checkedSubStatements,
      );

      if (statement !== null) {
        return statement;
      }

      statement = LoopStatementMaker.makeForEachList(
        typeBounds,
        localVariableMaker,
        statements,
        condition,
        checkedSubStatements,
      );

      if (statement !== null) {
        return statement;
      }
    }

    const lineNumber =
      condition === null ? UNKNOWN_LINE_NUMBER : condition.getLineNumber();

    switch (checkedSubStatements.size()) {
      case 0:
        if (lineNumber > 0) {
          const init = LoopStatementMaker.extractInit(statements, lineNumber);

          if (init !== null) {
            const checkedLoopBasicBlock = requireJavaReference(loopBasicBlock);
            return LoopStatementMaker.newClassFileForStatement(
              localVariableMaker,
              checkedLoopBasicBlock.getFromOffset(),
              checkedLoopBasicBlock.getToOffset(),
              init,
              condition,
              null,
              null,
            );
          }
        }
        break;
      case 1:
        if (lineNumber > 0) {
          const subStatement = checkedSubStatements.getFirst();
          const init = LoopStatementMaker.extractInit(statements, lineNumber);
          const checkedSubStatement = requireJavaReference(subStatement);

          if (checkedSubStatement.isExpressionStatement()) {
            const subExpression = requireJavaReference(
              checkedSubStatement.getExpression(),
            );

            if (subExpression.getLineNumber() === lineNumber) {
              const checkedLoopBasicBlock = requireJavaReference(loopBasicBlock);
              return LoopStatementMaker.newClassFileForStatement(
                localVariableMaker,
                checkedLoopBasicBlock.getFromOffset(),
                checkedLoopBasicBlock.getToOffset(),
                init,
                condition,
                subExpression,
                null,
              );
            }

            if (init !== null) {
              const checkedLoopBasicBlock = requireJavaReference(loopBasicBlock);
              return LoopStatementMaker.newClassFileForStatement(
                localVariableMaker,
                checkedLoopBasicBlock.getFromOffset(),
                checkedLoopBasicBlock.getToOffset(),
                init,
                condition,
                null,
                checkedSubStatement,
              );
            }
          } else if (init !== null) {
            const checkedLoopBasicBlock = requireJavaReference(loopBasicBlock);
            return LoopStatementMaker.newClassFileForStatement(
              localVariableMaker,
              checkedLoopBasicBlock.getFromOffset(),
              checkedLoopBasicBlock.getToOffset(),
              init,
              condition,
              null,
              checkedSubStatement,
            );
          }
        } else {
          return LoopStatementMaker.createForStatementWithoutLineNumber(
            localVariableMaker,
            loopBasicBlock,
            statements,
            condition,
            checkedSubStatements,
          );
        }
        break;
      default:
        if (lineNumber > 0) {
          const visitor = new SearchFirstLineNumberVisitor();
          requireJavaReference(checkedSubStatements.getFirst()).accept(visitor);
          const firstLineNumber = visitor.getLineNumber();
          const update = LoopStatementMaker.extractUpdate(
            checkedSubStatements,
            firstLineNumber,
          );
          const init = LoopStatementMaker.extractInit(statements, lineNumber);

          if (init !== null || update.size() > 0) {
            const checkedLoopBasicBlock = requireJavaReference(loopBasicBlock);
            return LoopStatementMaker.newClassFileForStatement(
              localVariableMaker,
              checkedLoopBasicBlock.getFromOffset(),
              checkedLoopBasicBlock.getToOffset(),
              init,
              condition,
              update,
              checkedSubStatements,
            );
          }
        } else {
          return LoopStatementMaker.createForStatementWithoutLineNumber(
            localVariableMaker,
            loopBasicBlock,
            statements,
            condition,
            checkedSubStatements,
          );
        }
        break;
    }

    return new WhileStatement(condition, checkedSubStatements);
  }

  protected static makeInfiniteLoop(
    localVariableMaker: LocalVariableMaker,
    loopBasicBlock: BasicBlock,
    statements: Statements,
    subStatements: Statements,
  ): Statement {
    const checkedSubStatements = requireJavaReference(subStatements);
    let subStatementsSize = checkedSubStatements.size();

    if (
      subStatementsSize > 0 &&
      checkedSubStatements.getLast() === ContinueStatement.CONTINUE
    ) {
      checkedSubStatements.removeLast();
      subStatementsSize--;
    }

    switch (subStatementsSize) {
      case 0:
        break;
      case 1: {
        const subStatement = requireJavaReference(
          checkedSubStatements.getFirst(),
        );

        if (subStatement.isExpressionStatement()) {
          const subExpression = requireJavaReference(
            subStatement.getExpression(),
          );
          const lineNumber = subExpression.getLineNumber();

          if (lineNumber > 0) {
            const init = LoopStatementMaker.extractInit(
              statements,
              lineNumber,
            );

            if (init !== null) {
              const checkedLoopBasicBlock =
                requireJavaReference(loopBasicBlock);
              return LoopStatementMaker.newClassFileForStatement(
                localVariableMaker,
                checkedLoopBasicBlock.getFromOffset(),
                checkedLoopBasicBlock.getToOffset(),
                init,
                null,
                subExpression,
                null,
              );
            }
          }
        }
        break;
      }
      default: {
        const visitor = new SearchFirstLineNumberVisitor();
        requireJavaReference(checkedSubStatements.get(0)).accept(visitor);
        const firstLineNumber = visitor.getLineNumber();

        if (firstLineNumber > 0) {
          const update = LoopStatementMaker.extractUpdate(
            checkedSubStatements,
            firstLineNumber,
          );

          if (update.size() > 0) {
            const init = LoopStatementMaker.extractInit(
              statements,
              requireJavaReference(update.getFirst()).getLineNumber(),
            );
            const checkedLoopBasicBlock =
              requireJavaReference(loopBasicBlock);

            return LoopStatementMaker.newClassFileForStatement(
              localVariableMaker,
              checkedLoopBasicBlock.getFromOffset(),
              checkedLoopBasicBlock.getToOffset(),
              init,
              null,
              update,
              checkedSubStatements,
            );
          }
        } else {
          const statement =
            LoopStatementMaker.createForStatementWithoutLineNumber(
              localVariableMaker,
              loopBasicBlock,
              statements,
              BooleanExpression.TRUE,
              checkedSubStatements,
            );

          if (statement !== null) {
            return statement;
          }
        }
        break;
      }
    }

    return new WhileStatement(BooleanExpression.TRUE, checkedSubStatements);
  }

  public static makeDoWhileLoop(
    loopBasicBlock: BasicBlock,
    condition: Expression | null,
    subStatements: Statements,
    jumps: Statements,
  ): Statement {
    requireJavaReference(subStatements).accept(
      LoopStatementMaker.REMOVE_LAST_CONTINUE_STATEMENT_VISITOR,
    );

    const loop = new DoWhileStatement(condition, subStatements);
    const checkedLoopBasicBlock = requireJavaReference(loopBasicBlock);
    const continueOffset = requireJavaReference(
      checkedLoopBasicBlock.getSub1(),
    ).getFromOffset();
    let breakOffset = requireJavaReference(
      checkedLoopBasicBlock.getNext(),
    ).getFromOffset();

    if (breakOffset <= 0) {
      breakOffset = checkedLoopBasicBlock.getToOffset();
    }

    return LoopStatementMaker.makeLabels(
      checkedLoopBasicBlock.getIndex(),
      continueOffset,
      breakOffset,
      loop,
      jumps,
    );
  }

  protected static extractInit(
    statements: Statements,
    lineNumber: number,
  ): BaseExpression | null {
    if (lineNumber > 0) {
      const checkedStatements = requireJavaReference(statements);

      switch (checkedStatements.size()) {
        case 0:
          break;
        case 1: {
          const statement = requireJavaReference(checkedStatements.getFirst());

          if (!statement.isExpressionStatement()) {
            break;
          }

          const expression = requireJavaReference(statement.getExpression());

          if (
            expression.getLineNumber() !== lineNumber ||
            !expression.isBinaryOperatorExpression() ||
            requireJavaReference(
              expression.getRightExpression(),
            ).getLineNumber() === 0
          ) {
            break;
          }

          checkedStatements.clear();
          return expression;
        }
        default: {
          const init = new Expressions();
          const iterator = checkedStatements.listIterator(
            checkedStatements.size(),
          );

          while (iterator.hasPrevious()) {
            const statement = requireJavaReference(iterator.previous());

            if (!statement.isExpressionStatement()) {
              break;
            }

            const expression = requireJavaReference(statement.getExpression());

            if (
              expression.getLineNumber() !== lineNumber ||
              !expression.isBinaryOperatorExpression() ||
              requireJavaReference(
                expression.getRightExpression(),
              ).getLineNumber() === 0
            ) {
              break;
            }

            init.add(expression);
            iterator.remove();
          }

          if (init.size() > 0) {
            if (init.size() > 1) {
              reverseExpressions(init);
            }
            return init;
          }
          break;
        }
      }
    }

    return null;
  }

  protected static extractUpdate(
    statements: Statements,
    firstLineNumber: number,
  ): Expressions {
    const checkedStatements = requireJavaReference(statements);
    const update = new Expressions();
    const iterator = checkedStatements.listIterator(checkedStatements.size());

    while (iterator.hasPrevious()) {
      const statement = requireJavaReference(iterator.previous());
      if (!statement.isExpressionStatement()) {
        break;
      }

      const expression = requireJavaReference(statement.getExpression());
      if (expression.getLineNumber() >= firstLineNumber) {
        break;
      }

      iterator.remove();
      update.add(expression);
    }

    if (update.size() > 1) {
      reverseExpressions(update);
    }

    return update;
  }

  protected static createForStatementWithoutLineNumber(
    localVariableMaker: LocalVariableMaker,
    basicBlock: BasicBlock,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements | null,
  ): Statement {
    const checkedStatements = requireJavaReference(statements);

    if (!checkedStatements.isEmpty()) {
      const init = requireJavaReference(
        requireJavaReference(checkedStatements.getLast()).getExpression(),
      );
      const leftExpression = requireJavaReference(init.getLeftExpression());

      if (leftExpression.isLocalVariableReferenceExpression()) {
        const localVariable =
          castClassFileLocalVariableReferenceExpression(
            leftExpression,
          ).getLocalVariable();
        const checkedSubStatements = requireJavaReference(subStatements);
        let update = requireJavaReference(
          requireJavaReference(checkedSubStatements.getLast()).getExpression(),
        );
        let expression: Expression;

        if (update.isBinaryOperatorExpression()) {
          expression = requireJavaReference(update.getLeftExpression());
        } else if (update.isPreOperatorExpression()) {
          expression = requireJavaReference(update.getExpression());
          update = new PostOperatorExpression(
            update.getLineNumber(),
            expression,
            update.getOperator(),
          );
        } else if (update.isPostOperatorExpression()) {
          expression = requireJavaReference(update.getExpression());
        } else {
          return new WhileStatement(condition, checkedSubStatements);
        }

        if (
          expression.isLocalVariableReferenceExpression() &&
          castClassFileLocalVariableReferenceExpression(
            expression,
          ).getLocalVariable() === localVariable
        ) {
          checkedStatements.removeLast();
          checkedSubStatements.removeLast();

          const forCondition =
            condition === BooleanExpression.TRUE ? null : condition;
          const checkedBasicBlock = requireJavaReference(basicBlock);

          return LoopStatementMaker.newClassFileForStatement(
            localVariableMaker,
            checkedBasicBlock.getFromOffset(),
            checkedBasicBlock.getToOffset(),
            init,
            forCondition,
            update,
            checkedSubStatements,
          );
        }
      }
    }

    return new WhileStatement(condition, subStatements);
  }

  protected static makeForEachArray(
    typeBounds: Map<string, BaseType>,
    localVariableMaker: LocalVariableMaker,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements,
  ): Statement | null {
    if (condition === null) {
      return null;
    }

    const checkedStatements = requireJavaReference(statements);
    const checkedSubStatements = requireJavaReference(subStatements);
    const statementsSize = checkedStatements.size();

    if (statementsSize < 3 || checkedSubStatements.size() < 2) {
      return null;
    }

    const statement = requireJavaReference(
      checkedStatements.get(statementsSize - 2),
    );

    if (!statement.isExpressionStatement()) {
      return null;
    }

    const lineNumber = condition.getLineNumber();
    let expression = requireJavaReference(statement.getExpression());

    if (
      expression.getLineNumber() !== lineNumber ||
      !expression.isBinaryOperatorExpression()
    ) {
      return null;
    }

    const lengthExpression = requireJavaReference(expression.getRightExpression());
    const lengthTarget = requireJavaReference(expression.getLeftExpression());

    if (
      !lengthExpression.isLengthExpression() ||
      !lengthTarget.isLocalVariableReferenceExpression()
    ) {
      return null;
    }

    expression = requireJavaReference(lengthExpression.getExpression());

    if (!expression.isLocalVariableReferenceExpression()) {
      return null;
    }

    const syntheticArray = requireJavaReference(
      castClassFileLocalVariableReferenceExpression(
        expression,
      ).getLocalVariable(),
    );
    const syntheticLength = requireJavaReference(
      castClassFileLocalVariableReferenceExpression(
        lengthTarget,
      ).getLocalVariable(),
    );
    const syntheticArrayName = syntheticArray.getName();

    if (
      syntheticArrayName !== null &&
      syntheticArrayName.indexOf("$") === -1
    ) {
      return null;
    }

    expression = requireJavaReference(
      requireJavaReference(checkedSubStatements.getFirst()).getExpression(),
    );
    const arrayCandidate = requireJavaReference(expression.getRightExpression());
    const itemCandidate = requireJavaReference(expression.getLeftExpression());

    if (
      !arrayCandidate.isArrayExpression() ||
      !itemCandidate.isLocalVariableReferenceExpression() ||
      expression.getLineNumber() !== condition.getLineNumber()
    ) {
      return null;
    }

    const arrayExpression = castArrayExpression(arrayCandidate);
    const arrayReference = requireJavaReference(arrayExpression.getExpression());
    const indexReference = requireJavaReference(arrayExpression.getIndex());

    if (
      !arrayReference.isLocalVariableReferenceExpression() ||
      !indexReference.isLocalVariableReferenceExpression()
    ) {
      return null;
    }
    if (
      castClassFileLocalVariableReferenceExpression(
        arrayReference,
      ).getLocalVariable() !== syntheticArray
    ) {
      return null;
    }

    const syntheticIndex = requireJavaReference(
      castClassFileLocalVariableReferenceExpression(
        indexReference,
      ).getLocalVariable(),
    );
    const item = requireJavaReference(
      castClassFileLocalVariableReferenceExpression(
        itemCandidate,
      ).getLocalVariable(),
    );
    const syntheticIndexName = syntheticIndex.getName();

    if (
      syntheticIndexName !== null &&
      syntheticIndexName.indexOf("$") === -1
    ) {
      return null;
    }

    expression = requireJavaReference(
      requireJavaReference(
        checkedStatements.get(statementsSize - 3),
      ).getExpression(),
    );
    const syntheticArrayTarget = requireJavaReference(
      expression.getLeftExpression(),
    );

    if (!syntheticArrayTarget.isLocalVariableReferenceExpression()) {
      return null;
    }
    if (
      castClassFileLocalVariableReferenceExpression(
        syntheticArrayTarget,
      ).getLocalVariable() !== syntheticArray
    ) {
      return null;
    }

    const array = requireJavaReference(expression.getRightExpression());
    const arrayType = array.getType();

    expression = requireJavaReference(
      requireJavaReference(
        checkedStatements.get(statementsSize - 1),
      ).getExpression(),
    );
    const indexTarget = requireJavaReference(expression.getLeftExpression());
    const zeroCandidate = requireJavaReference(expression.getRightExpression());

    if (
      expression.getLineNumber() !== lineNumber ||
      !indexTarget.isLocalVariableReferenceExpression() ||
      !zeroCandidate.isIntegerConstantExpression()
    ) {
      return null;
    }
    if (
      zeroCandidate.getIntegerValue() !== 0 ||
      castClassFileLocalVariableReferenceExpression(
        indexTarget,
      ).getLocalVariable() !== syntheticIndex
    ) {
      return null;
    }

    const conditionLeft = requireJavaReference(condition.getLeftExpression());
    const conditionRight = requireJavaReference(condition.getRightExpression());

    if (
      !conditionLeft.isLocalVariableReferenceExpression() ||
      !conditionRight.isLocalVariableReferenceExpression()
    ) {
      return null;
    }
    if (
      castClassFileLocalVariableReferenceExpression(
        conditionLeft,
      ).getLocalVariable() !== syntheticIndex ||
      castClassFileLocalVariableReferenceExpression(
        conditionRight,
      ).getLocalVariable() !== syntheticLength
    ) {
      return null;
    }

    expression = requireJavaReference(
      requireJavaReference(checkedSubStatements.getLast()).getExpression(),
    );

    if (
      expression.getLineNumber() !== lineNumber ||
      !expression.isPostOperatorExpression()
    ) {
      return null;
    }

    checkedStatements.removeLast();
    checkedStatements.removeLast();
    checkedStatements.removeLast();
    checkedSubStatements.removeFirst();
    checkedSubStatements.removeLast();

    item.setDeclared(true);
    const checkedArrayType = requireJavaReference(arrayType);
    const type = checkedArrayType.createType(
      (checkedArrayType.getDimension() - 1) | 0,
    );
    const itemType = item.getType();

    if (ObjectType.TYPE_OBJECT.equals(itemType)) {
      castObjectLocalVariable(item).setType(typeBounds, type);
    } else if (itemType.isGenericType()) {
      castGenericLocalVariable(item).setType(castGenericType(type));
    } else {
      item.typeOnRight(typeBounds, type);
    }

    const checkedLocalVariableMaker = requireJavaReference(localVariableMaker);
    checkedLocalVariableMaker.removeLocalVariable(syntheticArray);
    checkedLocalVariableMaker.removeLocalVariable(syntheticIndex);
    checkedLocalVariableMaker.removeLocalVariable(syntheticLength);

    return new ClassFileForEachStatement(item, array, checkedSubStatements);
  }

  protected static makeForEachList(
    typeBounds: Map<string, BaseType>,
    localVariableMaker: LocalVariableMaker,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements,
  ): Statement | null {
    if (condition === null) {
      return null;
    }

    const checkedStatements = requireJavaReference(statements);
    const checkedSubStatements = requireJavaReference(subStatements);

    if (checkedStatements.size() < 1 || checkedSubStatements.size() < 1) {
      return null;
    }

    if (!condition.isMethodInvocationExpression()) {
      return null;
    }

    let methodInvocation = castMethodInvocationExpression(condition);
    const conditionReceiver = requireJavaReference(
      methodInvocation.getExpression(),
    );

    if (
      requireJavaReference(methodInvocation.getName()) !== "hasNext" ||
      requireJavaReference(methodInvocation.getInternalTypeName()) !==
        "java/util/Iterator" ||
      !conditionReceiver.isLocalVariableReferenceExpression()
    ) {
      return null;
    }

    const syntheticIterator = requireJavaReference(
      castClassFileLocalVariableReferenceExpression(
        conditionReceiver,
      ).getLocalVariable(),
    );
    let binaryExpression = requireJavaReference(
      checkedStatements.getLast(),
    ).getExpression();

    if (
      binaryExpression === null ||
      !requireJavaReference(
        binaryExpression.getLeftExpression(),
      ).isLocalVariableReferenceExpression() ||
      !requireJavaReference(
        binaryExpression.getRightExpression(),
      ).isMethodInvocationExpression() ||
      binaryExpression.getLineNumber() !== condition.getLineNumber()
    ) {
      return null;
    }

    methodInvocation = castMethodInvocationExpression(
      requireJavaReference(binaryExpression.getRightExpression()),
    );

    if (
      requireJavaReference(methodInvocation.getName()) !== "iterator" ||
      requireJavaReference(methodInvocation.getDescriptor()) !==
        "()Ljava/util/Iterator;"
    ) {
      return null;
    }
    if (
      castClassFileLocalVariableReferenceExpression(
        requireJavaReference(binaryExpression.getLeftExpression()),
      ).getLocalVariable() !== syntheticIterator
    ) {
      return null;
    }

    let list = requireJavaReference(methodInvocation.getExpression());

    if (list.isCastExpression()) {
      list = requireJavaReference(list.getExpression());
    }

    binaryExpression = requireJavaReference(
      requireJavaReference(checkedSubStatements.getFirst()).getExpression(),
    );
    const itemCandidate = requireJavaReference(
      binaryExpression.getLeftExpression(),
    );

    if (!itemCandidate.isLocalVariableReferenceExpression()) {
      return null;
    }

    let expression = requireJavaReference(binaryExpression.getRightExpression());

    if (expression.isCastExpression()) {
      expression = requireJavaReference(expression.getExpression());
    }
    if (!expression.isMethodInvocationExpression()) {
      return null;
    }

    methodInvocation = castMethodInvocationExpression(expression);
    const nextReceiver = requireJavaReference(methodInvocation.getExpression());

    if (
      requireJavaReference(methodInvocation.getName()) !== "next" ||
      requireJavaReference(methodInvocation.getInternalTypeName()) !==
        "java/util/Iterator" ||
      !nextReceiver.isLocalVariableReferenceExpression()
    ) {
      return null;
    }
    if (
      castClassFileLocalVariableReferenceExpression(
        nextReceiver,
      ).getLocalVariable() !== syntheticIterator
    ) {
      return null;
    }

    const searchVisitor = new SearchLocalVariableReferenceVisitor();
    searchVisitor.init(syntheticIterator.getIndex());

    for (let index = 1, length = checkedSubStatements.size(); index < length; index++) {
      requireJavaReference(checkedSubStatements.get(index)).accept(searchVisitor);
    }

    if (searchVisitor.containsReference()) {
      return null;
    }

    const item = requireJavaReference(
      castClassFileLocalVariableReferenceExpression(
        itemCandidate,
      ).getLocalVariable(),
    );

    checkedStatements.removeLast();
    checkedSubStatements.remove(0);
    item.setDeclared(true);

    if (syntheticIterator.getReferences().size() === 3) {
      requireJavaReference(localVariableMaker).removeLocalVariable(
        syntheticIterator,
      );
    }

    let type = requireJavaReference(list.getType());

    if (type.isObjectType()) {
      const listType = castObjectType(type);
      const typeArguments = listType.getTypeArguments();

      if (typeArguments === null) {
        if (!ObjectType.TYPE_OBJECT.equals(item.getType())) {
          if (list.isNewExpression()) {
            castClassFileNewExpression(list).setType(
              listType.createType(DiamondTypeArgument.DIAMOND),
            );
          } else {
            list = new CastExpression(
              ObjectType.TYPE_ITERABLE.createType(item.getType()),
              list,
            );
          }
        }
      } else {
        const typeVisitor = new CreateTypeFromTypeArgumentVisitor();
        typeArguments.acceptTypeArgumentVisitor(typeVisitor);
        const projectedType = typeVisitor.getType();

        if (projectedType !== null) {
          type = projectedType;
          const itemType = item.getType();

          if (ObjectType.TYPE_OBJECT.equals(itemType)) {
            castObjectLocalVariable(item).setType(typeBounds, type);
          } else if (itemType.isGenericType()) {
            castGenericLocalVariable(item).setType(castGenericType(type));
          } else {
            item.typeOnRight(typeBounds, type);
          }
        }
      }
    }

    return new ClassFileForEachStatement(item, list, checkedSubStatements);
  }

  protected static newClassFileForStatement(
    localVariableMaker: LocalVariableMaker,
    fromOffset: number,
    toOffset: number,
    init: BaseExpression | null,
    condition: Expression | null,
    update: BaseExpression | null,
    statements: BaseStatement | null,
  ): ClassFileForStatement {
    if (init !== null) {
      const visitor = new SearchFromOffsetVisitor();
      init.accept(visitor);
      const offset = visitor.getOffset();

      if (fromOffset > offset) {
        fromOffset = offset;
      }
    }

    const visitor = new ChangeFrameOfLocalVariablesVisitor(
      localVariableMaker,
    );

    if (condition !== null) {
      condition.accept(visitor);
    }
    if (update !== null) {
      update.accept(visitor);
    }

    return new ClassFileForStatement(
      fromOffset,
      toOffset,
      init,
      condition,
      update,
      statements,
    );
  }

  protected static makeLabels(
    loopIndex: number,
    continueOffset: number,
    breakOffset: number,
    loop: Statement,
    jumps: Statements,
  ): Statement {
    const checkedJumps = requireJavaReference(jumps);

    if (!checkedJumps.isEmpty()) {
      const iterator = checkedJumps.iterator();
      const label = `label${String(loopIndex)}`;
      let createLabel = false;

      while (iterator.hasNext()) {
        const statement = requireJavaReference(
          castClassFileBreakContinueStatement(iterator.next()),
        );
        const offset = statement.getOffset();
        const targetOffset = statement.getTargetOffset();

        if (targetOffset === continueOffset) {
          statement.setStatement(new ContinueStatement(label));
          createLabel = true;
          iterator.remove();
        } else if (targetOffset === breakOffset) {
          statement.setStatement(new BreakStatement(label));
          createLabel = true;
          iterator.remove();
        } else if (continueOffset <= offset && offset < breakOffset) {
          if (
            continueOffset <= targetOffset &&
            targetOffset < breakOffset
          ) {
            if (statement.isContinueLabel()) {
              statement.setStatement(new ContinueStatement(label));
              createLabel = true;
            } else {
              statement.setStatement(ContinueStatement.CONTINUE);
            }
            iterator.remove();
          } else {
            statement.setContinueLabel(true);
          }
        }
      }

      if (createLabel) {
        return new LabelStatement(label, loop);
      }
    }

    return loop;
  }
}
