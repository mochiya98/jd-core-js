/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Constants } from "../../../../model/classfile/Constants.ts";
import type { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import { BooleanExpression } from "../../../../model/javasyntax/expression/BooleanExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../../../model/javasyntax/expression/Expression.ts";
import { NewArrayMaker } from "./NewArrayMaker.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import { NoExpression } from "../../../../model/javasyntax/expression/NoExpression.ts";
import { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import { PostOperatorExpression } from "../../../../model/javasyntax/expression/PostOperatorExpression.ts";
import { StringConstantExpression } from "../../../../model/javasyntax/expression/StringConstantExpression.ts";
import { TernaryOperatorExpression } from "../../../../model/javasyntax/expression/TernaryOperatorExpression.ts";
import { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import { AssertStatement } from "../../../../model/javasyntax/statement/AssertStatement.ts";
import { BreakStatement } from "../../../../model/javasyntax/statement/BreakStatement.ts";
import { CommentStatement } from "../../../../model/javasyntax/statement/CommentStatement.ts";
import { ContinueStatement } from "../../../../model/javasyntax/statement/ContinueStatement.ts";
import { ExpressionStatement } from "../../../../model/javasyntax/statement/ExpressionStatement.ts";
import { IfElseStatement } from "../../../../model/javasyntax/statement/IfElseStatement.ts";
import { IfStatement } from "../../../../model/javasyntax/statement/IfStatement.ts";
import { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import { ReturnStatement } from "../../../../model/javasyntax/statement/ReturnStatement.ts";
import { SwitchStatement } from "../../../../model/javasyntax/statement/SwitchStatement.ts";
import { TryStatement } from "../../../../model/javasyntax/statement/TryStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import { DefaultStack } from "../../../../util/DefaultStack.ts";
import {
  BasicBlock,
  type BasicBlockExceptionHandler,
  type BasicBlockSwitchCase,
} from "../model/cfg/BasicBlock.ts";
import type { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileBreakContinueStatement } from "../model/javasyntax/statement/ClassFileBreakContinueStatement.ts";
import { ClassFileTryStatement } from "../model/javasyntax/statement/ClassFileTryStatement.ts";
import { RemoveBinaryOpReturnStatementsVisitor } from "../visitor/RemoveBinaryOpReturnStatementsVisitor.ts";
import { RemoveFinallyStatementsVisitor } from "../visitor/RemoveFinallyStatementsVisitor.ts";
import { SearchFirstLineNumberVisitor } from "../visitor/SearchFirstLineNumberVisitor.ts";
import { UpdateIntegerConstantTypeVisitor } from "../visitor/UpdateIntegerConstantTypeVisitor.ts";
import { MergeTryWithResourcesStatementVisitor } from "../visitor/MergeTryWithResourcesStatementVisitor.ts";
import type { ControlFlowGraph } from "../model/cfg/ControlFlowGraph.ts";
import { WatchDog } from "./WatchDog.ts";
import { ByteCodeParser } from "./ByteCodeParser.ts";
import { SwitchStatementMaker } from "./SwitchStatementMaker.ts";
import { LoopStatementMaker } from "./LoopStatementMaker.ts";
import { SynchronizedStatementMaker } from "./SynchronizedStatementMaker.ts";
import { TryWithResourcesStatementMaker } from "./TryWithResourcesStatementMaker.ts";
import type { LocalVariableMaker } from "./LocalVariableMaker.ts";
import type { TypeMaker } from "./TypeMaker.ts";

function checkBitIndex(index: number): number {
  const normalized = index | 0;
  if (normalized < 0) {
    throw javaError("IndexOutOfBoundsException");
  }
  return normalized;
}

class StatementMakerBitSet {
  protected readonly bits: boolean[] = [];

  public get(index: number): boolean {
    return this.bits[checkBitIndex(index)] ?? false;
  }

  public set(index: number): void {
    const normalized = checkBitIndex(index);
    while (this.bits.length <= normalized) {
      this.bits.push(false);
    }
    this.bits[normalized] = true;
  }
}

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

function javaEquals(left: unknown, right: unknown): boolean {
  const resolvedLeft = requireJavaReference(left);

  if (typeof resolvedLeft === "object" || typeof resolvedLeft === "function") {
    const equals = (resolvedLeft as { equals?: unknown }).equals;
    if (typeof equals === "function") {
      return Boolean(equals.call(resolvedLeft, right));
    }
  }

  return resolvedLeft === right;
}

function castFieldReferenceExpression(
  value: Expression,
): FieldReferenceExpression {
  if (!(value instanceof FieldReferenceExpression)) {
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

function castPrimitiveType(value: Type): PrimitiveType {
  if (!(value instanceof PrimitiveType)) {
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

function castSwitchStatement(value: Statement): SwitchStatement {
  if (!(value instanceof SwitchStatement)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castExpressionStatement(value: Statement): ExpressionStatement {
  if (!(value instanceof ExpressionStatement)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castBinaryOperatorExpression(
  value: Expression,
): BinaryOperatorExpression {
  if (!(value instanceof BinaryOperatorExpression)) {
    throw javaError("ClassCastException");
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

function readJavaByte(code: Uint8Array, offset: number): number {
  const normalizedOffset = offset | 0;
  if (normalizedOffset < 0 || normalizedOffset >= code.length) {
    throw javaError("ArrayIndexOutOfBoundsException");
  }

  const value = code[normalizedOffset] as number;
  return value > 127 ? value - 256 : value;
}

function compareSwitchCases(
  left: BasicBlockSwitchCase,
  right: BasicBlockSwitchCase,
): number {
  const offsetDifference = (left.getOffset() - right.getOffset()) | 0;
  return offsetDifference !== 0
    ? offsetDifference
    : (left.getValue() - right.getValue()) | 0;
}

const FINALLY_EXCEPTION_EXPRESSION = new NullExpression(
  new ObjectType("java/lang/Exception", "java.lang.Exception", "Exception"),
);
const MERGE_TRY_WITH_RESOURCES_STATEMENT_VISITOR =
  new MergeTryWithResourcesStatementVisitor();

/** Java-ordered CFG-to-statement reconstruction and final normalization pipeline. */
export class StatementMaker {
  protected typeMaker: TypeMaker;
  protected typeBounds: Map<string, BaseType>;
  protected localVariableMaker: LocalVariableMaker;
  protected byteCodeParser: ByteCodeParser;
  protected majorVersion: number;
  protected internalTypeName: string;
  protected bodyDeclaration: ClassFileBodyDeclaration;
  protected stack = new DefaultStack<Expression>();
  protected removeFinallyStatementsVisitor: RemoveFinallyStatementsVisitor;
  protected removeBinaryOpReturnStatementsVisitor: RemoveBinaryOpReturnStatementsVisitor;
  protected updateIntegerConstantTypeVisitor: UpdateIntegerConstantTypeVisitor;
  protected searchFirstLineNumberVisitor = new SearchFirstLineNumberVisitor();
  protected memberVisitor = new MemberVisitor();
  protected removeFinallyStatementsFlag = false;
  protected mergeTryWithResourcesStatementFlag = false;

  public constructor(
    typeMaker: TypeMaker,
    localVariableMaker: LocalVariableMaker,
    comd: ClassFileConstructorOrMethodDeclaration,
  ) {
    const resolvedComd = requireJavaReference(comd);
    const classFile = resolvedComd.getClassFile();

    this.typeMaker = typeMaker;
    this.typeBounds = resolvedComd.getTypeBounds() as Map<string, BaseType>;
    this.localVariableMaker = localVariableMaker;

    const resolvedClassFile = requireJavaReference(classFile);
    this.majorVersion = resolvedClassFile.getMajorVersion() | 0;
    this.internalTypeName = resolvedClassFile.getInternalTypeName() as string;
    this.bodyDeclaration =
      resolvedComd.getBodyDeclaration() as ClassFileBodyDeclaration;
    this.byteCodeParser = new ByteCodeParser(
      typeMaker,
      localVariableMaker,
      resolvedClassFile,
      this.bodyDeclaration,
      resolvedComd,
    );
    this.removeFinallyStatementsVisitor = new RemoveFinallyStatementsVisitor(
      localVariableMaker,
    );
    this.removeBinaryOpReturnStatementsVisitor =
      new RemoveBinaryOpReturnStatementsVisitor(localVariableMaker);
    this.updateIntegerConstantTypeVisitor = new UpdateIntegerConstantTypeVisitor(
      resolvedComd.getReturnedType() as Type,
    );
  }

  public make(controlFlowGraph: ControlFlowGraph): Statements {
    const statements = new Statements();
    const jumps = new Statements();
    const watchdog = new WatchDog();

    requireJavaReference(this.localVariableMaker).pushFrame(statements);

    this.makeStatements(
      watchdog,
      requireJavaReference(controlFlowGraph).getStart(),
      statements,
      jumps,
    );

    if (this.removeFinallyStatementsFlag) {
      requireJavaReference(this.removeFinallyStatementsVisitor).init();
      statements.accept(this.removeFinallyStatementsVisitor);
    }

    if (this.mergeTryWithResourcesStatementFlag) {
      statements.accept(MERGE_TRY_WITH_RESOURCES_STATEMENT_VISITOR);
    }

    statements.accept(this.removeBinaryOpReturnStatementsVisitor);

    if (
      !statements.isEmpty() &&
      requireJavaReference(statements.getLast()).isReturnStatement()
    ) {
      statements.removeLast();
    }

    requireJavaReference(this.localVariableMaker).popFrame();

    statements.accept(this.updateIntegerConstantTypeVisitor);
    this.replacePreOperatorWithPostOperator(statements);

    if (!jumps.isEmpty()) {
      this.updateJumpStatements(jumps);
    }

    return statements;
  }

  protected parseTernaryOperator(
    lineNumber: number,
    condition: Expression,
    expressionTrue: Expression,
    expressionFalse: Expression,
  ): Expression {
    if (
      javaEquals(
        ObjectType.TYPE_CLASS,
        requireJavaReference(expressionTrue).getType(),
      ) &&
      javaEquals(
        ObjectType.TYPE_CLASS,
        requireJavaReference(expressionFalse).getType(),
      ) &&
      requireJavaReference(condition).isBinaryOperatorExpression()
    ) {
      if (
        requireJavaReference(condition.getLeftExpression())
          .isFieldReferenceExpression() &&
        requireJavaReference(condition.getRightExpression()).isNullExpression()
      ) {
        const fieldCondition = castFieldReferenceExpression(
          requireJavaReference(condition.getLeftExpression()),
        );

        if (
          requireJavaReference(fieldCondition.getInternalTypeName()) ===
          this.internalTypeName
        ) {
          const fieldName = requireJavaReference(fieldCondition.getName());

          if (fieldName.startsWith("class$")) {
            if (
              requireJavaReference(condition.getOperator()) === "==" &&
              expressionTrue.isBinaryOperatorExpression() &&
              this.checkFieldReference(fieldName, expressionFalse)
            ) {
              if (
                requireJavaReference(expressionTrue.getRightExpression())
                  .isMethodInvocationExpression() &&
                this.checkFieldReference(
                  fieldName,
                  requireJavaReference(expressionTrue.getLeftExpression()),
                )
              ) {
                const invocation = castMethodInvocationExpression(
                  requireJavaReference(expressionTrue.getRightExpression()),
                );

                if (
                  requireJavaReference(invocation.getParameters())
                    .isStringConstantExpression() &&
                  requireJavaReference(invocation.getName()) === "class$" &&
                  requireJavaReference(invocation.getInternalTypeName()) ===
                    this.internalTypeName
                ) {
                  return this.createObjectTypeReferenceDotClassExpression(
                    lineNumber,
                    fieldName,
                    invocation,
                  );
                }
              }
            } else if (
              requireJavaReference(condition.getOperator()) === "!=" &&
              expressionFalse.isBinaryOperatorExpression() &&
              this.checkFieldReference(fieldName, expressionTrue)
            ) {
              if (
                requireJavaReference(expressionFalse.getRightExpression())
                  .isMethodInvocationExpression() &&
                this.checkFieldReference(
                  fieldName,
                  requireJavaReference(expressionFalse.getLeftExpression()),
                )
              ) {
                const invocation = castMethodInvocationExpression(
                  requireJavaReference(expressionFalse.getRightExpression()),
                );

                if (
                  requireJavaReference(invocation.getParameters())
                    .isStringConstantExpression() &&
                  requireJavaReference(invocation.getName()) === "class$" &&
                  requireJavaReference(invocation.getInternalTypeName()) ===
                    this.internalTypeName
                ) {
                  return this.createObjectTypeReferenceDotClassExpression(
                    lineNumber,
                    fieldName,
                    invocation,
                  );
                }
              }
            }
          }
        }
      }
    }

    return this.newTernaryOperatorExpression(
      lineNumber,
      condition,
      expressionTrue,
      expressionFalse,
    );
  }

  protected newTernaryOperatorExpression(
    lineNumber: number,
    condition: Expression,
    expressionTrue: Expression,
    expressionFalse: Expression,
  ): TernaryOperatorExpression {
    const resolvedExpressionTrue = requireJavaReference(expressionTrue);
    const resolvedExpressionFalse = requireJavaReference(expressionFalse);
    const expressionTrueType = resolvedExpressionTrue.getType() as Type;
    const expressionFalseType = resolvedExpressionFalse.getType() as Type;
    let type: Type;

    if (resolvedExpressionTrue.isNullExpression()) {
      type = expressionFalseType;
    } else if (resolvedExpressionFalse.isNullExpression()) {
      type = expressionTrueType;
    } else if (javaEquals(expressionTrueType, expressionFalseType)) {
      type = expressionTrueType;
    } else if (
      requireJavaReference(expressionTrueType).isPrimitiveType() &&
      requireJavaReference(expressionFalseType).isPrimitiveType()
    ) {
      const truePrimitiveType = castPrimitiveType(expressionTrueType);
      const falsePrimitiveType = castPrimitiveType(expressionFalseType);
      let flags = truePrimitiveType.getFlags() | falsePrimitiveType.getFlags();

      if ((flags & PrimitiveType.FLAG_DOUBLE) !== 0) {
        type = PrimitiveType.TYPE_DOUBLE;
      } else if ((flags & PrimitiveType.FLAG_FLOAT) !== 0) {
        type = PrimitiveType.TYPE_FLOAT;
      } else if ((flags & PrimitiveType.FLAG_LONG) !== 0) {
        type = PrimitiveType.TYPE_LONG;
      } else {
        flags = truePrimitiveType.getFlags() & falsePrimitiveType.getFlags();

        if ((flags & PrimitiveType.FLAG_INT) !== 0) {
          type = PrimitiveType.TYPE_INT;
        } else if ((flags & PrimitiveType.FLAG_SHORT) !== 0) {
          type = PrimitiveType.TYPE_SHORT;
        } else if ((flags & PrimitiveType.FLAG_CHAR) !== 0) {
          type = PrimitiveType.TYPE_CHAR;
        } else if ((flags & PrimitiveType.FLAG_BYTE) !== 0) {
          type = PrimitiveType.TYPE_BYTE;
        } else {
          type = PrimitiveType.MAYBE_BOOLEAN_TYPE;
        }
      }
    } else if (
      requireJavaReference(expressionTrueType).isObjectType() &&
      requireJavaReference(expressionFalseType).isObjectType()
    ) {
      const objectTypeTrue = castObjectType(expressionTrueType);
      const objectTypeFalse = castObjectType(expressionFalseType);

      if (
        requireJavaReference(this.typeMaker).isAssignable(
          this.typeBounds,
          objectTypeTrue,
          objectTypeFalse,
        )
      ) {
        type = this.getTernaryOperatorExpressionType(
          objectTypeTrue,
          objectTypeFalse,
        );
      } else if (
        requireJavaReference(this.typeMaker).isAssignable(
          this.typeBounds,
          objectTypeFalse,
          objectTypeTrue,
        )
      ) {
        type = this.getTernaryOperatorExpressionType(
          objectTypeFalse,
          objectTypeTrue,
        );
      } else {
        type = ObjectType.TYPE_UNDEFINED_OBJECT;
      }
    } else {
      type = ObjectType.TYPE_UNDEFINED_OBJECT;
    }

    return new TernaryOperatorExpression(
      lineNumber,
      type,
      condition,
      expressionTrue,
      expressionFalse,
    );
  }

  protected getTernaryOperatorExpressionType(
    objectType1: ObjectType,
    objectType2: ObjectType,
  ): Type {
    if (objectType1.getTypeArguments() === null) {
      return objectType1;
    }
    if (objectType2.getTypeArguments() === null) {
      return objectType1.createType(null);
    }
    if (
      objectType1.isTypeArgumentAssignableFrom(this.typeBounds, objectType2)
    ) {
      return objectType1;
    }
    if (
      objectType2.isTypeArgumentAssignableFrom(this.typeBounds, objectType1)
    ) {
      return objectType1.createType(objectType2.getTypeArguments());
    }

    return objectType1.createType(null);
  }

  protected checkFieldReference(
    fieldName: string,
    expression: Expression,
  ): boolean {
    const resolvedExpression = requireJavaReference(expression);

    if (resolvedExpression.isFieldReferenceExpression()) {
      const fieldReference = castFieldReferenceExpression(resolvedExpression);
      return (
        requireJavaReference(fieldReference.getName()) === fieldName &&
        requireJavaReference(fieldReference.getInternalTypeName()) ===
          this.internalTypeName
      );
    }

    return false;
  }

  protected makeStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    const resolvedBasicBlock = requireJavaReference(basicBlock);
    switch (resolvedBasicBlock.getType()) {
      case BasicBlock.TYPE_START: {
        const next = resolvedBasicBlock.getNext() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, next);
        this.makeStatements(watchdog, next, statements, jumps);
        break;
      }
      case BasicBlock.TYPE_END:
        break;
      case BasicBlock.TYPE_STATEMENTS: {
        const next = resolvedBasicBlock.getNext() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, next);
        this.parseByteCode(resolvedBasicBlock, statements);
        this.makeStatements(watchdog, next, statements, jumps);
        break;
      }
      case BasicBlock.TYPE_THROW: {
        this.parseByteCode(resolvedBasicBlock, statements);
        this.makeStatements(
          watchdog,
          resolvedBasicBlock.getNext() as BasicBlock,
          statements,
          jumps,
        );
        break;
      }
      case BasicBlock.TYPE_RETURN:
        requireJavaReference(statements).add(ReturnStatement.RETURN);
        break;
      case BasicBlock.TYPE_RETURN_VALUE:
      case BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR:
        this.parseByteCode(resolvedBasicBlock, statements);
        break;
      case BasicBlock.TYPE_SWITCH:
        this.parseSwitch(watchdog, resolvedBasicBlock, statements, jumps);
        break;
      case BasicBlock.TYPE_SWITCH_BREAK:
        requireJavaReference(statements).add(BreakStatement.BREAK);
        break;
      case BasicBlock.TYPE_TRY:
        this.parseTry(
          watchdog,
          resolvedBasicBlock,
          statements,
          jumps,
          false,
          false,
        );
        break;
      case BasicBlock.TYPE_TRY_JSR:
        this.parseTry(
          watchdog,
          resolvedBasicBlock,
          statements,
          jumps,
          true,
          false,
        );
        break;
      case BasicBlock.TYPE_TRY_ECLIPSE:
        this.parseTry(
          watchdog,
          resolvedBasicBlock,
          statements,
          jumps,
          false,
          true,
        );
        break;
      case BasicBlock.TYPE_JSR:
        this.parseJSR(watchdog, resolvedBasicBlock, statements, jumps);
        break;
      case BasicBlock.TYPE_RET:
        this.parseByteCode(resolvedBasicBlock, statements);
        break;
      case BasicBlock.TYPE_IF:
        this.parseIf(watchdog, resolvedBasicBlock, statements, jumps);
        break;
      case BasicBlock.TYPE_IF_ELSE: {
        const conditionBlock = resolvedBasicBlock.getCondition() as BasicBlock;
        requireJavaReference(watchdog).check(
          resolvedBasicBlock,
          conditionBlock,
        );
        this.makeStatements(
          watchdog,
          conditionBlock,
          statements,
          jumps,
        );
        const condition = this.stack.pop();
        const backup = new DefaultStack<Expression>(this.stack);

        const sub1 = resolvedBasicBlock.getSub1() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, sub1);
        const subStatements = this.makeSubStatements(
          watchdog,
          sub1,
          statements,
          jumps,
        );

        const sub2 = resolvedBasicBlock.getSub2() as BasicBlock;
        if (
          !requireJavaReference(sub2).matchType(
            BasicBlock.TYPE_LOOP_END |
              BasicBlock.TYPE_LOOP_CONTINUE |
              BasicBlock.TYPE_LOOP_START,
          ) &&
          this.stack.size() !== backup.size()
        ) {
          this.stack.copy(backup);
        }

        requireJavaReference(watchdog).check(resolvedBasicBlock, sub2);
        const elseStatements = this.makeSubStatements(
          watchdog,
          sub2,
          statements,
          jumps,
        );
        requireJavaReference(statements).add(
          new IfElseStatement(condition, subStatements, elseStatements),
        );

        const next = resolvedBasicBlock.getNext() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, next);
        this.makeStatements(watchdog, next, statements, jumps);
        break;
      }
      case BasicBlock.TYPE_CONDITION: {
        const sub1 = resolvedBasicBlock.getSub1() as BasicBlock;
        if (sub1 !== BasicBlock.END) {
          this.stack.push(
            this.makeExpression(watchdog, sub1, statements, jumps),
          );
        }

        const sub2 = resolvedBasicBlock.getSub2() as BasicBlock;
        if (sub2 !== BasicBlock.END) {
          this.stack.push(
            this.makeExpression(watchdog, sub2, statements, jumps),
          );
        }

        this.parseByteCode(resolvedBasicBlock, statements);
        break;
      }
      case BasicBlock.TYPE_CONDITION_OR: {
        const sub1 = resolvedBasicBlock.getSub1() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, sub1);
        const expression1 = this.makeExpression(
          watchdog,
          sub1,
          statements,
          jumps,
        );

        const sub2 = resolvedBasicBlock.getSub2() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, sub2);
        const expression2 = this.makeExpression(
          watchdog,
          sub2,
          statements,
          jumps,
        );

        this.stack.push(
          new BinaryOperatorExpression(
            resolvedBasicBlock.getFirstLineNumber(),
            PrimitiveType.TYPE_BOOLEAN,
            expression1,
            "||",
            expression2,
            14,
          ),
        );
        break;
      }
      case BasicBlock.TYPE_CONDITION_AND: {
        const sub1 = resolvedBasicBlock.getSub1() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, sub1);
        const expression1 = this.makeExpression(
          watchdog,
          sub1,
          statements,
          jumps,
        );

        const sub2 = resolvedBasicBlock.getSub2() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, sub2);
        const expression2 = this.makeExpression(
          watchdog,
          sub2,
          statements,
          jumps,
        );

        this.stack.push(
          new BinaryOperatorExpression(
            resolvedBasicBlock.getFirstLineNumber(),
            PrimitiveType.TYPE_BOOLEAN,
            expression1,
            "&&",
            expression2,
            13,
          ),
        );
        break;
      }
      case BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR:
      case BasicBlock.TYPE_TERNARY_OPERATOR: {
        const conditionBlock = resolvedBasicBlock.getCondition() as BasicBlock;
        requireJavaReference(watchdog).check(
          resolvedBasicBlock,
          conditionBlock,
        );
        this.makeStatements(
          watchdog,
          conditionBlock,
          statements,
          jumps,
        );
        const condition = this.stack.pop();
        const backup = new DefaultStack<Expression>(this.stack);

        const sub1 = resolvedBasicBlock.getSub1() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, sub1);
        const expression1 = this.makeExpression(
          watchdog,
          sub1,
          statements,
          jumps,
        );
        if (this.stack.size() !== backup.size()) {
          this.stack.copy(backup);
        }

        const sub2 = resolvedBasicBlock.getSub2() as BasicBlock;
        requireJavaReference(watchdog).check(resolvedBasicBlock, sub2);
        const expression2 = this.makeExpression(
          watchdog,
          sub2,
          statements,
          jumps,
        );
        this.stack.push(
          this.parseTernaryOperator(
            resolvedBasicBlock.getFirstLineNumber(),
            condition,
            expression1,
            expression2,
          ),
        );

        if (
          resolvedBasicBlock.getType() ===
          BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR
        ) {
          this.parseByteCode(resolvedBasicBlock, statements);
        } else {
          const next = resolvedBasicBlock.getNext() as BasicBlock;
          requireJavaReference(watchdog).check(resolvedBasicBlock, next);
          this.makeStatements(watchdog, next, statements, jumps);
        }
        break;
      }
      case BasicBlock.TYPE_LOOP: {
        this.parseLoop(watchdog, resolvedBasicBlock, statements, jumps);
        break;
      }
      case BasicBlock.TYPE_LOOP_START:
      case BasicBlock.TYPE_LOOP_CONTINUE:
        requireJavaReference(statements).add(ContinueStatement.CONTINUE);
        break;
      case BasicBlock.TYPE_LOOP_END:
        requireJavaReference(statements).add(BreakStatement.BREAK);
        break;
      case BasicBlock.TYPE_JUMP: {
        const jump: Statement = new ClassFileBreakContinueStatement(
          resolvedBasicBlock.getFromOffset(),
          resolvedBasicBlock.getToOffset(),
        );
        requireJavaReference(statements).add(jump);
        requireJavaReference(jumps).add(jump);
        break;
      }
      case BasicBlock.TYPE_INFINITE_GOTO:
        requireJavaReference(statements).add(
          new WhileStatement(BooleanExpression.TRUE, null),
        );
        break;
      default:
        break;
    }
  }

  protected parseLoop(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    const resolvedBasicBlock = requireJavaReference(basicBlock);
    let sub1 = requireJavaReference(resolvedBasicBlock.getSub1());
    let updateBasicBlock: BasicBlock | null = null;

    if (
      sub1.getType() === BasicBlock.TYPE_IF &&
      sub1.getCondition() === BasicBlock.END
    ) {
      updateBasicBlock = sub1.getNext();
      sub1 = requireJavaReference(sub1.getSub1());
    }

    if (sub1.getType() === BasicBlock.TYPE_IF) {
      const ifBasicBlock = sub1;

      if (ifBasicBlock.getNext() === BasicBlock.LOOP_END) {
        this.makeStatements(
          watchdog,
          requireJavaReference(ifBasicBlock.getCondition()),
          statements,
          jumps,
        );
        statements.add(
          LoopStatementMaker.makeLoop(
            this.majorVersion,
            this.typeBounds,
            this.localVariableMaker,
            resolvedBasicBlock,
            statements,
            this.stack.pop(),
            this.makeSubStatements(
              watchdog,
              requireJavaReference(ifBasicBlock.getSub1()),
              statements,
              jumps,
              updateBasicBlock,
            ),
            jumps,
          ),
        );
        this.makeStatements(
          watchdog,
          requireJavaReference(resolvedBasicBlock.getNext()),
          statements,
          jumps,
        );
        return;
      }

      if (ifBasicBlock.getSub1() === BasicBlock.LOOP_END) {
        if (ifBasicBlock.getNext() === BasicBlock.LOOP_START) {
          requireJavaReference(ifBasicBlock.getCondition()).inverseCondition();

          const subStatements = new Statements();
          this.makeStatements(
            watchdog,
            requireJavaReference(ifBasicBlock.getCondition()),
            subStatements,
            jumps,
          );
          this.replacePreOperatorWithPostOperator(subStatements);
          statements.add(
            LoopStatementMaker.makeDoWhileLoop(
              resolvedBasicBlock,
              this.stack.pop(),
              subStatements,
              jumps,
            ),
          );
        } else {
          requireJavaReference(ifBasicBlock.getCondition()).inverseCondition();
          this.makeStatements(
            watchdog,
            requireJavaReference(ifBasicBlock.getCondition()),
            statements,
            jumps,
          );
          statements.add(
            LoopStatementMaker.makeLoop(
              this.majorVersion,
              this.typeBounds,
              this.localVariableMaker,
              resolvedBasicBlock,
              statements,
              this.stack.pop(),
              this.makeSubStatements(
                watchdog,
                requireJavaReference(ifBasicBlock.getNext()),
                statements,
                jumps,
                updateBasicBlock,
              ),
              jumps,
            ),
          );
        }

        this.makeStatements(
          watchdog,
          requireJavaReference(resolvedBasicBlock.getNext()),
          statements,
          jumps,
        );
        return;
      }
    }

    let next = requireJavaReference(sub1.getNext());
    let last = sub1;

    while (
      next.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR) &&
      next.getPredecessors().size() === 1
    ) {
      last = next;
      next = requireJavaReference(next.getNext());
    }

    if (
      next === BasicBlock.LOOP_START &&
      last.getType() === BasicBlock.TYPE_IF &&
      last.getSub1() === BasicBlock.LOOP_END &&
      this.countStartLoop(sub1) === 1
    ) {
      requireJavaReference(last.getCondition()).inverseCondition();
      last.setType(BasicBlock.TYPE_END);

      let subStatements: Statements;

      if (
        sub1.getType() === BasicBlock.TYPE_LOOP &&
        sub1.getNext() === last &&
        this.countStartLoop(requireJavaReference(sub1.getSub1())) === 0
      ) {
        StatementMaker.changeEndLoopToStartLoop(
          new StatementMakerBitSet(),
          requireJavaReference(sub1.getSub1()),
        );
        subStatements = this.makeSubStatements(
          watchdog,
          requireJavaReference(sub1.getSub1()),
          statements,
          jumps,
          updateBasicBlock,
        );
        subStatements.removeLast();
      } else {
        this.createDoWhileContinue(last);
        subStatements = this.makeSubStatements(
          watchdog,
          sub1,
          statements,
          jumps,
          updateBasicBlock,
        );
      }

      this.makeStatements(
        watchdog,
        requireJavaReference(last.getCondition()),
        subStatements,
        jumps,
      );
      statements.add(
        LoopStatementMaker.makeDoWhileLoop(
          resolvedBasicBlock,
          this.stack.pop(),
          subStatements,
          jumps,
        ),
      );
    } else {
      statements.add(
        LoopStatementMaker.makeLoop(
          this.localVariableMaker,
          resolvedBasicBlock,
          statements,
          this.makeSubStatements(
            watchdog,
            sub1,
            statements,
            jumps,
            updateBasicBlock,
          ),
          jumps,
        ),
      );
    }

    this.makeStatements(
      watchdog,
      requireJavaReference(resolvedBasicBlock.getNext()),
      statements,
      jumps,
    );
  }

  protected countStartLoop(basicBlock: BasicBlock): number {
    let current = requireJavaReference(basicBlock);
    let count = 0;

    while (current.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)) {
      switch (current.getType()) {
        case BasicBlock.TYPE_SWITCH:
          for (const switchCase of current.getSwitchCases()) {
            count += this.countStartLoop(
              requireJavaReference(switchCase.getBasicBlock()),
            );
          }
          break;
        case BasicBlock.TYPE_TRY:
        case BasicBlock.TYPE_TRY_JSR:
        case BasicBlock.TYPE_TRY_ECLIPSE:
          count += this.countStartLoop(
            requireJavaReference(current.getSub1()),
          );
          for (const exceptionHandler of current.getExceptionHandlers()) {
            count += this.countStartLoop(
              requireJavaReference(exceptionHandler.getBasicBlock()),
            );
          }
          break;
        case BasicBlock.TYPE_IF_ELSE:
        case BasicBlock.TYPE_TERNARY_OPERATOR:
          count += this.countStartLoop(
            requireJavaReference(current.getSub2()),
          );
          count += this.countStartLoop(
            requireJavaReference(current.getSub1()),
          );
          break;
        case BasicBlock.TYPE_IF:
          count += this.countStartLoop(
            requireJavaReference(current.getSub1()),
          );
          break;
      }

      current = requireJavaReference(current.getNext());
    }

    if (current.getType() === BasicBlock.TYPE_LOOP_START) {
      count++;
    }

    return count;
  }

  protected createDoWhileContinue(last: BasicBlock): void {
    const resolvedLast = requireJavaReference(last);
    let change: boolean;

    do {
      change = false;

      for (const predecessor of resolvedLast.getPredecessors()) {
        if (predecessor.getType() === BasicBlock.TYPE_IF) {
          let tail = requireJavaReference(predecessor.getSub1());

          if (tail.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)) {
            let next = requireJavaReference(tail.getNext());

            while (next.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)) {
              tail = next;
              next = requireJavaReference(next.getNext());
            }

            if (next === BasicBlock.END) {
              requireJavaReference(predecessor.getCondition()).inverseCondition();
              predecessor.setNext(predecessor.getSub1());
              resolvedLast.getPredecessors().remove(predecessor);
              resolvedLast.getPredecessors().add(tail);
              tail.setNext(resolvedLast);
              predecessor.setSub1(BasicBlock.LOOP_START);
              change = true;
            }
          }
        }
      }
    } while (change);
  }

  protected static changeEndLoopToStartLoop(
    visited: StatementMakerBitSet,
    basicBlock: BasicBlock,
  ): void {
    const current = requireJavaReference(basicBlock);

    if (
      !current.matchType(BasicBlock.GROUP_END | BasicBlock.TYPE_LOOP_END) &&
      !visited.get(current.getIndex())
    ) {
      visited.set(current.getIndex());

      switch (current.getType()) {
        case BasicBlock.TYPE_CONDITIONAL_BRANCH:
        case BasicBlock.TYPE_JSR:
        case BasicBlock.TYPE_CONDITION: {
          const branch = requireJavaReference(current.getBranch());
          if (branch === BasicBlock.LOOP_END) {
            current.setBranch(BasicBlock.LOOP_START);
          } else {
            StatementMaker.changeEndLoopToStartLoop(visited, branch);
          }
          const next = requireJavaReference(current.getNext());
          if (next === BasicBlock.LOOP_END) {
            current.setNext(BasicBlock.LOOP_START);
          } else {
            StatementMaker.changeEndLoopToStartLoop(visited, next);
          }
          break;
        }
        case BasicBlock.TYPE_START:
        case BasicBlock.TYPE_STATEMENTS:
        case BasicBlock.TYPE_GOTO:
        case BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR:
        case BasicBlock.TYPE_LOOP: {
          const next = requireJavaReference(current.getNext());
          if (next === BasicBlock.LOOP_END) {
            current.setNext(BasicBlock.LOOP_START);
          } else {
            StatementMaker.changeEndLoopToStartLoop(visited, next);
          }
          break;
        }
        case BasicBlock.TYPE_TRY_DECLARATION:
        case BasicBlock.TYPE_TRY:
        case BasicBlock.TYPE_TRY_JSR:
        case BasicBlock.TYPE_TRY_ECLIPSE:
          for (const exceptionHandler of current.getExceptionHandlers()) {
            const handlerBlock = requireJavaReference(
              exceptionHandler.getBasicBlock(),
            );
            if (handlerBlock === BasicBlock.LOOP_END) {
              exceptionHandler.setBasicBlock(BasicBlock.LOOP_START);
            } else {
              StatementMaker.changeEndLoopToStartLoop(visited, handlerBlock);
            }
          }
          break;
        case BasicBlock.TYPE_IF_ELSE:
        case BasicBlock.TYPE_TERNARY_OPERATOR: {
          const sub2 = requireJavaReference(current.getSub2());
          if (sub2 === BasicBlock.LOOP_END) {
            current.setSub2(BasicBlock.LOOP_START);
          } else {
            StatementMaker.changeEndLoopToStartLoop(visited, sub2);
          }
          const sub1 = requireJavaReference(current.getSub1());
          if (sub1 === BasicBlock.LOOP_END) {
            current.setSub1(BasicBlock.LOOP_START);
          } else {
            StatementMaker.changeEndLoopToStartLoop(visited, sub1);
          }
          const next = requireJavaReference(current.getNext());
          if (next === BasicBlock.LOOP_END) {
            current.setNext(BasicBlock.LOOP_START);
          } else {
            StatementMaker.changeEndLoopToStartLoop(visited, next);
          }
          break;
        }
        case BasicBlock.TYPE_IF: {
          const sub1 = requireJavaReference(current.getSub1());
          if (sub1 === BasicBlock.LOOP_END) {
            current.setSub1(BasicBlock.LOOP_START);
          } else {
            StatementMaker.changeEndLoopToStartLoop(visited, sub1);
          }
          const next = requireJavaReference(current.getNext());
          if (next === BasicBlock.LOOP_END) {
            current.setNext(BasicBlock.LOOP_START);
          } else {
            StatementMaker.changeEndLoopToStartLoop(visited, next);
          }
          break;
        }
        case BasicBlock.TYPE_SWITCH:
        case BasicBlock.TYPE_SWITCH_DECLARATION:
          for (const switchCase of current.getSwitchCases()) {
            const caseBlock = requireJavaReference(switchCase.getBasicBlock());
            if (caseBlock === BasicBlock.LOOP_END) {
              switchCase.setBasicBlock(BasicBlock.LOOP_START);
            } else {
              StatementMaker.changeEndLoopToStartLoop(visited, caseBlock);
            }
          }
          break;
      }
    }
  }

  protected parseSwitch(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    const resolvedBasicBlock = requireJavaReference(basicBlock);
    const resolvedStatements = requireJavaReference(statements);
    this.parseByteCode(resolvedBasicBlock, resolvedStatements);

    const switchCases = requireJavaReference(resolvedBasicBlock.getSwitchCases());
    const switchStatement = castSwitchStatement(
      requireJavaReference(resolvedStatements.getLast()),
    );
    const condition = requireJavaReference(switchStatement.getCondition());
    const conditionType = requireJavaReference(condition.getType());
    const blocks = requireJavaReference(switchStatement.getBlocks());
    const localStack = new DefaultStack<Expression>(this.stack);
    switchCases.sort(compareSwitchCases);

    for (let index = 0, length = switchCases.size(); index < length; index++) {
      const switchCase = requireJavaReference(switchCases.get(index));
      const caseBlock = requireJavaReference(switchCase.getBasicBlock());
      let nextIndex = index + 1;

      while (
        nextIndex < length &&
        caseBlock ===
          requireJavaReference(switchCases.get(nextIndex)).getBasicBlock()
      ) {
        nextIndex++;
      }

      const subStatements = new Statements();
      this.stack.copy(localStack);
      this.makeStatements(watchdog, caseBlock, subStatements, jumps);
      this.replacePreOperatorWithPostOperator(subStatements);

      if (switchCase.isDefaultCase()) {
        blocks.add(
          new SwitchStatement.LabelBlock(
            SwitchStatement.DEFAULT_LABEL,
            subStatements,
          ),
        );
      } else if (nextIndex === index + 1) {
        const label = new SwitchStatement.ExpressionLabel(
          new IntegerConstantExpression(conditionType, switchCase.getValue()),
        );
        blocks.add(new SwitchStatement.LabelBlock(label, subStatements));
      } else {
        const labels = new DefaultList<
          InstanceType<typeof SwitchStatement.ExpressionLabel> | null
        >(nextIndex - index);

        for (; index < nextIndex; index++) {
          labels.add(
            new SwitchStatement.ExpressionLabel(
              new IntegerConstantExpression(
                conditionType,
                requireJavaReference(switchCases.get(index)).getValue(),
              ),
            ),
          );
        }

        blocks.add(new SwitchStatement.MultiLabelsBlock(labels, subStatements));
        index--;
      }
    }

    const size = resolvedStatements.size();
    if (
      size > 3 &&
      condition.isLocalVariableReferenceExpression() &&
      requireJavaReference(resolvedStatements.get(size - 2)).isSwitchStatement()
    ) {
      SwitchStatementMaker.makeSwitchString(
        requireJavaReference(this.localVariableMaker),
        resolvedStatements,
        switchStatement,
      );
    } else if (condition.isArrayExpression()) {
      SwitchStatementMaker.makeSwitchEnum(
        requireJavaReference(this.bodyDeclaration),
        switchStatement,
      );
    }

    this.makeStatements(
      watchdog,
      resolvedBasicBlock.getNext() as BasicBlock,
      resolvedStatements,
      jumps,
    );
  }

  protected parseTry(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
    jsr: boolean,
    eclipse: boolean,
  ): void {
    const resolvedBasicBlock = requireJavaReference(basicBlock);
    const resolvedStatements = requireJavaReference(statements);
    const catchClauses = new DefaultList<
      InstanceType<typeof ClassFileTryStatement.CatchClause> | null
    >();
    let finallyStatements: Statements | null = null;

    const tryStatements = this.makeSubStatements(
      watchdog,
      resolvedBasicBlock.getSub1() as BasicBlock,
      resolvedStatements,
      jumps,
    );

    for (const nullableHandler of requireJavaReference(
      resolvedBasicBlock.getExceptionHandlers(),
    )) {
      const exceptionHandler = requireJavaReference(
        nullableHandler,
      ) as BasicBlockExceptionHandler;
      const internalThrowableName = exceptionHandler.getInternalThrowableName();

      if (internalThrowableName === null) {
        this.stack.push(FINALLY_EXCEPTION_EXPRESSION);
        finallyStatements = this.makeSubStatements(
          watchdog,
          exceptionHandler.getBasicBlock(),
          resolvedStatements,
          jumps,
        );

        if (
          !requireJavaReference(finallyStatements.getFirst())
            .isMonitorEnterStatement()
        ) {
          this.removeFinallyStatementsFlag =
            this.removeFinallyStatementsFlag || !jsr;

          const leftExpression = requireJavaReference(
            requireJavaReference(
              requireJavaReference(finallyStatements.getFirst()).getExpression(),
            ).getLeftExpression(),
          );

          if (leftExpression.isLocalVariableReferenceExpression()) {
            const lastStatement = requireJavaReference(
              finallyStatements.getLast(),
            );

            if (lastStatement.isThrowStatement()) {
              const expression = requireJavaReference(
                lastStatement.getExpression(),
              );

              if (expression.isLocalVariableReferenceExpression()) {
                const firstReference =
                  castClassFileLocalVariableReferenceExpression(expression);
                const secondReference =
                  castClassFileLocalVariableReferenceExpression(leftExpression);

                if (
                  firstReference.getLocalVariable() ===
                  secondReference.getLocalVariable()
                ) {
                  requireJavaReference(this.localVariableMaker).removeLocalVariable(
                    secondReference.getLocalVariable(),
                  );
                  finallyStatements.removeFirst();
                }
              }
            }
          }

          finallyStatements.removeLast();
        }
      } else {
        this.stack.push(
          new NullExpression(
            requireJavaReference(this.typeMaker).makeFromInternalTypeName(
              internalThrowableName,
            ),
          ),
        );

        const catchStatements = new Statements();
        const localVariableMaker = requireJavaReference(this.localVariableMaker);
        localVariableMaker.pushFrame(catchStatements);

        const handlerBlock = requireJavaReference(
          exceptionHandler.getBasicBlock(),
        );
        const controlFlowGraph = requireJavaReference(
          handlerBlock.getControlFlowGraph(),
        );
        let lineNumber = controlFlowGraph.getLineNumber(
          handlerBlock.getFromOffset(),
        );
        const index = ByteCodeParser.getExceptionLocalVariableIndex(handlerBlock);
        const objectType = requireJavaReference(
          requireJavaReference(this.typeMaker).makeFromInternalTypeName(
            internalThrowableName,
          ),
        );
        let offset = handlerBlock.getFromOffset();
        const method = requireJavaReference(controlFlowGraph.getMethod());
        const attributeCode = requireJavaReference(
          method.getAttribute<AttributeCode>("Code"),
        );
        const code = requireJavaReference(attributeCode.getCode());

        if (readJavaByte(code, offset) === 58) {
          offset = (offset + 2) | 0;
        } else {
          offset = (offset + 1) | 0;
        }

        const exception = localVariableMaker.getExceptionLocalVariable(
          index,
          offset,
          objectType,
        );

        this.makeStatements(
          watchdog,
          handlerBlock,
          catchStatements,
          jumps,
        );
        localVariableMaker.popFrame();
        this.removeExceptionReference(catchStatements);

        if (lineNumber !== UNKNOWN_LINE_NUMBER) {
          this.searchFirstLineNumberVisitor.init();
          this.searchFirstLineNumberVisitor.visitStatements(catchStatements);
          if (this.searchFirstLineNumberVisitor.getLineNumber() === lineNumber) {
            lineNumber = UNKNOWN_LINE_NUMBER;
          }
        }

        this.replacePreOperatorWithPostOperator(catchStatements);

        const catchClause = new ClassFileTryStatement.CatchClause(
          lineNumber,
          objectType,
          exception,
          catchStatements,
        );
        const otherInternalThrowableNames =
          exceptionHandler.getOtherInternalThrowableNames();

        if (otherInternalThrowableNames !== null) {
          for (const name of otherInternalThrowableNames) {
            catchClause.addType(
              requireJavaReference(this.typeMaker).makeFromInternalTypeName(
                name as string,
              ),
            );
          }
        }

        catchClauses.add(catchClause);
      }
    }

    let statement: Statement | null = null;

    if (
      finallyStatements !== null &&
      finallyStatements.size() > 0 &&
      requireJavaReference(finallyStatements.getFirst()).isMonitorExitStatement()
    ) {
      statement = SynchronizedStatementMaker.make(
        requireJavaReference(this.localVariableMaker),
        resolvedStatements,
        tryStatements,
      );
    } else {
      if (this.majorVersion >= 51) {
        statement = TryWithResourcesStatementMaker.make(
          requireJavaReference(this.localVariableMaker),
          resolvedStatements,
          tryStatements,
          catchClauses as DefaultList<InstanceType<typeof TryStatement.CatchClause> | null>,
          finallyStatements,
        );
      }

      if (statement === null) {
        statement = new ClassFileTryStatement(
          tryStatements,
          catchClauses,
          finallyStatements,
          jsr,
          eclipse,
        );
      } else {
        this.mergeTryWithResourcesStatementFlag = true;
      }
    }

    resolvedStatements.add(statement);
    this.makeStatements(
      watchdog,
      resolvedBasicBlock.getNext() as BasicBlock,
      resolvedStatements,
      jumps,
    );
  }

  protected removeExceptionReference(catchStatements: Statements): void {
    const resolvedStatements = requireJavaReference(catchStatements);

    if (
      resolvedStatements.size() > 0 &&
      requireJavaReference(resolvedStatements.getFirst()).isExpressionStatement()
    ) {
      const expression = requireJavaReference(
        requireJavaReference(resolvedStatements.getFirst()).getExpression(),
      );

      if (expression.isBinaryOperatorExpression()) {
        if (
          requireJavaReference(expression.getLeftExpression())
            .isLocalVariableReferenceExpression() &&
          requireJavaReference(expression.getRightExpression()).isNullExpression()
        ) {
          resolvedStatements.removeFirst();
        }
      } else if (expression.isNullExpression()) {
        resolvedStatements.removeFirst();
      }
    }
  }

  protected parseJSR(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    const resolvedBasicBlock = requireJavaReference(basicBlock);
    const resolvedStatements = requireJavaReference(statements);
    const statementCount = resolvedStatements.size();

    this.parseByteCode(resolvedBasicBlock, resolvedStatements);
    this.makeStatements(
      watchdog,
      resolvedBasicBlock.getBranch() as BasicBlock,
      resolvedStatements,
      jumps,
    );
    this.makeStatements(
      watchdog,
      resolvedBasicBlock.getNext() as BasicBlock,
      resolvedStatements,
      jumps,
    );

    const expressionStatement = castExpressionStatement(
      requireJavaReference(resolvedStatements.get(statementCount)),
    );
    const binaryExpression = castBinaryOperatorExpression(
      requireJavaReference(expressionStatement.getExpression()),
    );
    const reference = castClassFileLocalVariableReferenceExpression(
      requireJavaReference(binaryExpression.getLeftExpression()),
    );

    requireJavaReference(this.localVariableMaker).removeLocalVariable(
      reference.getLocalVariable(),
    );
    resolvedStatements.remove(statementCount);
  }

  protected parseIf(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    const resolvedBasicBlock = requireJavaReference(basicBlock);
    let conditionBlock = resolvedBasicBlock.getCondition() as BasicBlock;

    if (
      requireJavaReference(conditionBlock).getType() ===
      BasicBlock.TYPE_CONDITION_AND
    ) {
      conditionBlock = conditionBlock.getSub1() as BasicBlock;
    }

    if (
      ByteCodeParser.isAssertCondition(
        this.internalTypeName,
        conditionBlock,
      )
    ) {
      let condition: Expression;

      if (conditionBlock === resolvedBasicBlock.getCondition()) {
        condition = new BooleanExpression(
          conditionBlock.getFirstLineNumber(),
          false,
        );
      } else {
        conditionBlock = requireJavaReference(
          resolvedBasicBlock.getCondition(),
        ).getSub2() as BasicBlock;
        requireJavaReference(conditionBlock).inverseCondition();
        this.makeStatements(
          watchdog,
          conditionBlock,
          statements,
          jumps,
        );
        condition = this.stack.pop();
      }

      const subStatements = this.makeSubStatements(
        watchdog,
        resolvedBasicBlock.getSub1() as BasicBlock,
        statements,
        jumps,
      );
      let message: Expression | null = null;

      const firstStatement = requireJavaReference(subStatements.getFirst());
      if (firstStatement.isThrowStatement()) {
        const expression = requireJavaReference(firstStatement.getExpression());
        if (expression.isNewExpression()) {
          const parameters = expression.getParameters();
          if (parameters !== null && !parameters.isList()) {
            message = parameters.getFirst();
          }
        }
      }

      requireJavaReference(statements).add(
        new AssertStatement(condition, message),
      );
      this.makeStatements(
        watchdog,
        resolvedBasicBlock.getNext() as BasicBlock,
        statements,
        jumps,
      );
      return;
    }

    this.makeStatements(
      watchdog,
      resolvedBasicBlock.getCondition() as BasicBlock,
      statements,
      jumps,
    );
    const condition = this.stack.pop();
    const backup = new DefaultStack<Expression>(this.stack);
    const subStatements = this.makeSubStatements(
      watchdog,
      resolvedBasicBlock.getSub1() as BasicBlock,
      statements,
      jumps,
    );

    if (this.stack.size() !== backup.size()) {
      this.stack.copy(backup);
    }

    const resolvedStatements = requireJavaReference(statements);
    resolvedStatements.add(new IfStatement(condition, subStatements));
    const index = resolvedStatements.size();
    this.makeStatements(
      watchdog,
      resolvedBasicBlock.getNext() as BasicBlock,
      resolvedStatements,
      jumps,
    );

    if (
      subStatements.size() === 1 &&
      index + 1 === resolvedStatements.size() &&
      requireJavaReference(subStatements.getFirst())
        .isReturnExpressionStatement() &&
      requireJavaReference(resolvedStatements.get(index))
        .isReturnExpressionStatement()
    ) {
      const firstReturn = requireJavaReference(subStatements.getFirst());

      if (
        requireJavaReference(condition).getLineNumber() >=
        firstReturn.getLineNumber()
      ) {
        const secondReturn = requireJavaReference(
          resolvedStatements.get(index),
        );

        if (firstReturn.getLineNumber() === secondReturn.getLineNumber()) {
          while (resolvedStatements.size() > index - 1) {
            resolvedStatements.removeLast();
          }
          resolvedStatements.add(
            new ReturnExpressionStatement(
              this.newTernaryOperatorExpression(
                firstReturn.getLineNumber(),
                condition,
                firstReturn.getExpression(),
                secondReturn.getExpression(),
              ),
            ),
          );
        }
      }
    }
  }

  protected makeSubStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): Statements;
  protected makeSubStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
    updateBasicBlock: BasicBlock | null,
  ): Statements;
  protected makeSubStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
    updateBasicBlock?: BasicBlock | null,
  ): Statements {
    if (arguments.length === 5) {
      const subStatements = this.makeSubStatements(
        watchdog,
        basicBlock,
        statements,
        jumps,
      );

      if (updateBasicBlock !== null) {
        subStatements.addAll(
          this.makeSubStatements(
            watchdog,
            updateBasicBlock as BasicBlock,
            statements,
            jumps,
          ),
        );
      }

      return subStatements;
    }

    const subStatements = new Statements();
    const parentStatements = requireJavaReference(statements);

    if (
      !parentStatements.isEmpty() &&
      requireJavaReference(parentStatements.getLast()).isMonitorEnterStatement()
    ) {
      subStatements.add(parentStatements.removeLast());
    }

    requireJavaReference(this.localVariableMaker).pushFrame(subStatements);
    this.makeStatements(watchdog, basicBlock, subStatements, jumps);
    requireJavaReference(this.localVariableMaker).popFrame();
    this.replacePreOperatorWithPostOperator(subStatements);

    if (
      !subStatements.isEmpty() &&
      requireJavaReference(subStatements.getFirst()).isMonitorEnterStatement()
    ) {
      parentStatements.add(subStatements.removeFirst());
    }

    return subStatements;
  }

  protected makeExpression(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): Expression {
    const parentStatements = requireJavaReference(statements);
    const initialStatementCount = parentStatements.size();

    this.makeStatements(watchdog, basicBlock, parentStatements, jumps);

    if (this.stack.isEmpty()) {
      return new StringConstantExpression("JD-Core does not support Kotlin");
    }

    let expression = this.stack.pop();

    if (parentStatements.size() > initialStatementCount) {
      const statement = requireJavaReference(parentStatements.getLast());
      const binaryExpression = statement.getExpression();

      if (binaryExpression !== NoExpression.NO_EXPRESSION) {
        const resolvedBinaryExpression = requireJavaReference(binaryExpression);

        if (resolvedBinaryExpression.getRightExpression() === expression) {
          parentStatements.removeLast();
          expression = resolvedBinaryExpression;
        } else if (requireJavaReference(expression).isNewArray()) {
          expression = NewArrayMaker.make(parentStatements, expression);
        }
      }
    }

    return expression;
  }

  protected parseByteCode(
    basicBlock: BasicBlock,
    statements: Statements,
  ): void {
    requireJavaReference(this.byteCodeParser).parse(
      basicBlock,
      statements,
      this.stack,
    );
  }

  protected replacePreOperatorWithPostOperator(statements: Statements): void {
    const iterator = requireJavaReference(statements).iterator();

    while (iterator.hasNext()) {
      const statement = requireJavaReference(iterator.next());

      if (
        requireJavaReference(statement.getExpression()).isPreOperatorExpression()
      ) {
        const preOperatorExpression = requireJavaReference(
          statement.getExpression(),
        );
        const operator = preOperatorExpression.getOperator();

        if (operator === "++" || operator === "--") {
          if (statement.isExpressionStatement()) {
            if (!(statement instanceof ExpressionStatement)) {
              throw javaError("ClassCastException");
            }
            statement.setExpression(
              new PostOperatorExpression(
                preOperatorExpression.getLineNumber(),
                preOperatorExpression.getExpression(),
                operator,
              ),
            );
          } else if (statement.isReturnExpressionStatement()) {
            if (!(statement instanceof ReturnExpressionStatement)) {
              throw javaError("ClassCastException");
            }
            statement.setExpression(
              new PostOperatorExpression(
                preOperatorExpression.getLineNumber(),
                preOperatorExpression.getExpression(),
                operator,
              ),
            );
          }
        }
      }
    }
  }

  protected updateJumpStatements(jumps: Statements): void {
    const iterator = requireJavaReference(jumps).iterator();

    while (iterator.hasNext()) {
      const candidate = iterator.next();
      if (
        candidate !== null &&
        !(candidate instanceof ClassFileBreakContinueStatement)
      ) {
        throw javaError("ClassCastException");
      }

      const statement = requireJavaReference(candidate);
      statement.setStatement(
        new CommentStatement(
          `// Byte code: goto -> ${String(statement.getTargetOffset())}`,
        ),
      );
    }
  }

  protected createObjectTypeReferenceDotClassExpression(
    lineNumber: number,
    fieldName: string,
    invocation: MethodInvocationExpression,
  ): Expression {
    this.memberVisitor.init(fieldName);

    for (const nullableField of requireJavaReference(
      requireJavaReference(this.bodyDeclaration).getFieldDeclarations(),
    )) {
      const field = requireJavaReference(nullableField);
      requireJavaReference(field.getFieldDeclarators()).accept(this.memberVisitor);
      if (this.memberVisitor.found()) {
        field.setFlags((field.getFlags() | Constants.ACC_SYNTHETIC) | 0);
        break;
      }
    }

    this.memberVisitor.init("class$");

    for (const nullableMethod of requireJavaReference(
      requireJavaReference(this.bodyDeclaration).getMethodDeclarations(),
    )) {
      const method = requireJavaReference(nullableMethod);
      method.accept(this.memberVisitor);
      if (this.memberVisitor.found()) {
        method.setFlags((method.getFlags() | Constants.ACC_SYNTHETIC) | 0);
        break;
      }
    }

    const typeName = requireJavaReference(invocation.getParameters()).getStringValue();
    const objectType = requireJavaReference(
      this.typeMaker,
    ).makeFromInternalTypeName(
      requireJavaReference(typeName).replaceAll(".", "/"),
    );

    return new TypeReferenceDotClassExpression(lineNumber, objectType);
  }
}

class MemberVisitor extends AbstractJavaSyntaxVisitor {
  protected name: string | null = null;
  protected isFound = false;

  public init(name: string): void {
    this.name = name;
    this.isFound = false;
  }

  public found(): boolean {
    return this.isFound;
  }

  public override visitFieldDeclarator(declaration: FieldDeclarator): void {
    const wasFound = this.isFound;
    const matches =
      requireJavaReference(requireJavaReference(declaration).getName()) ===
      this.name;
    this.isFound = wasFound || matches;
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    const wasFound = this.isFound;
    const matches =
      requireJavaReference(requireJavaReference(declaration).getName()) ===
      this.name;
    this.isFound = wasFound || matches;
  }
}
