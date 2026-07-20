/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ClassFile } from "../../../../model/classfile/ClassFile.ts";
import type { ConstantPool } from "../../../../model/classfile/ConstantPool.ts";
import { Constant } from "../../../../model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../../../model/classfile/constant/ConstantClass.ts";
import { ConstantDouble } from "../../../../model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../../../model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../../../model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../../../model/classfile/constant/ConstantLong.ts";
import { ConstantMethodHandle } from "../../../../model/classfile/constant/ConstantMethodHandle.ts";
import { ConstantMethodType } from "../../../../model/classfile/constant/ConstantMethodType.ts";
import { ConstantMemberRef } from "../../../../model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../../../model/classfile/constant/ConstantNameAndType.ts";
import { ConstantString } from "../../../../model/classfile/constant/ConstantString.ts";
import { ConstantUtf8 } from "../../../../model/classfile/constant/ConstantUtf8.ts";
import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { AttributeBootstrapMethods } from "../../../../model/classfile/attribute/AttributeBootstrapMethods.ts";
import type { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { AbstractNopDeclarationVisitor } from "../../../../model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import type { BaseFormalParameter } from "../../../../model/javasyntax/declaration/BaseFormalParameter.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import { FormalParameter } from "../../../../model/javasyntax/declaration/FormalParameter.ts";
import { FormalParameters } from "../../../../model/javasyntax/declaration/FormalParameters.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import {
  UNKNOWN_LINE_NUMBER,
  type Expression,
} from "../../../../model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import { InstanceOfExpression } from "../../../../model/javasyntax/expression/InstanceOfExpression.ts";
import { LambdaIdentifiersExpression } from "../../../../model/javasyntax/expression/LambdaIdentifiersExpression.ts";
import { LengthExpression } from "../../../../model/javasyntax/expression/LengthExpression.ts";
import { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import { MethodReferenceExpression } from "../../../../model/javasyntax/expression/MethodReferenceExpression.ts";
import { NewArray } from "../../../../model/javasyntax/expression/NewArray.ts";
import { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { PostOperatorExpression } from "../../../../model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../../../model/javasyntax/expression/PreOperatorExpression.ts";
import { StringConstantExpression } from "../../../../model/javasyntax/expression/StringConstantExpression.ts";
import { SuperExpression } from "../../../../model/javasyntax/expression/SuperExpression.ts";
import { ThisExpression } from "../../../../model/javasyntax/expression/ThisExpression.ts";
import { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import { Expressions } from "../../../../model/javasyntax/expression/Expressions.ts";
import type { BaseStatement } from "../../../../model/javasyntax/statement/BaseStatement.ts";
import { ExpressionStatement } from "../../../../model/javasyntax/statement/ExpressionStatement.ts";
import { LambdaExpressionStatement } from "../../../../model/javasyntax/statement/LambdaExpressionStatement.ts";
import { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import { ReturnStatement } from "../../../../model/javasyntax/statement/ReturnStatement.ts";
import { ThrowStatement } from "../../../../model/javasyntax/statement/ThrowStatement.ts";
import {
  SwitchStatement,
  type SwitchStatementBlock,
} from "../../../../model/javasyntax/statement/SwitchStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import type { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";
import { PrimitiveTypeUtil } from "./PrimitiveTypeUtil.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import type { DefaultStack } from "../../../../util/DefaultStack.ts";
import type { BasicBlock } from "../model/cfg/BasicBlock.ts";
import type { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileMethodDeclaration } from "../model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileCmpExpression } from "../model/javasyntax/expression/ClassFileCmpExpression.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileNewExpression } from "../model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileMonitorEnterStatement } from "../model/javasyntax/statement/ClassFileMonitorEnterStatement.ts";
import { ClassFileMonitorExitStatement } from "../model/javasyntax/statement/ClassFileMonitorExitStatement.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { LocalVariableMaker } from "./LocalVariableMaker.ts";
import { AbstractTypeParametersToTypeArgumentsBinder } from "./AbstractTypeParametersToTypeArgumentsBinder.ts";
import { Java5TypeParametersToTypeArgumentsBinder } from "./Java5TypeParametersToTypeArgumentsBinder.ts";
import { JavaTypeParametersToTypeArgumentsBinder } from "./JavaTypeParametersToTypeArgumentsBinder.ts";
import { NewArrayMaker } from "./NewArrayMaker.ts";
import { StringConcatenationUtil } from "./StringConcatenationUtil.ts";
import { EraseTypeArgumentVisitor } from "../visitor/EraseTypeArgumentVisitor.ts";
import { RenameLocalVariablesVisitor } from "../visitor/RenameLocalVariablesVisitor.ts";
import { SearchFirstLineNumberVisitor } from "../visitor/SearchFirstLineNumberVisitor.ts";
import { MethodTypes, type TypeMaker } from "./TypeMaker.ts";

const FLOAT_MIN_VALUE = Math.fround(1.401298464324817e-45);
const FLOAT_MAX_VALUE = Math.fround(3.4028234663852886e38);
const LONG_MIN_VALUE = -(1n << 63n);
const LONG_MAX_VALUE = (1n << 63n) - 1n;

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function requireReference<Value>(value: Value | null | undefined): Value {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function readByte(code: Uint8Array, index: number): number {
  const normalizedIndex = index | 0;
  const value = code[normalizedIndex];
  if (value === undefined) {
    throw javaError(
      "ArrayIndexOutOfBoundsException",
      `Index ${normalizedIndex} out of bounds for length ${code.length}`,
    );
  }
  return value;
}

function readArrayElement<Value>(
  values: readonly (Value | null)[] | null | undefined,
  index: number,
): Value | null {
  const resolvedValues = requireReference(values);
  const normalizedIndex = index | 0;
  if (normalizedIndex < 0 || normalizedIndex >= resolvedValues.length) {
    throw javaError(
      "ArrayIndexOutOfBoundsException",
      `Index ${normalizedIndex} out of bounds for length ${resolvedValues.length}`,
    );
  }
  return resolvedValues[normalizedIndex] ?? null;
}

function readNumberArrayElement(
  values: readonly number[] | null | undefined,
  index: number,
): number {
  const resolvedValues = requireReference(values);
  const normalizedIndex = index | 0;
  const value = resolvedValues[normalizedIndex];
  if (value === undefined) {
    throw javaError(
      "ArrayIndexOutOfBoundsException",
      `Index ${normalizedIndex} out of bounds for length ${resolvedValues.length}`,
    );
  }
  return value | 0;
}

function castConstant<T extends Constant>(
  value: Constant | null,
  constructor: abstract new (...args: never[]) => T,
): T {
  if (value === null) {
    throw javaError("NullPointerException");
  }
  if (!(value instanceof constructor)) {
    throw javaError("ClassCastException");
  }
  return value;
}

function pushExpression(
  stack: DefaultStack<Expression> | null | undefined,
  expression: Expression,
): void {
  requireReference(stack).push(expression);
}

class MemberVisitor extends AbstractJavaSyntaxVisitor {
  private name: string | null = null;
  private descriptor: string | null = null;
  private foundFlag = false;

  public init(name: string, descriptor: string | null): void {
    this.name = name;
    this.descriptor = descriptor;
    this.foundFlag = false;
  }

  public found(): boolean {
    return this.foundFlag;
  }

  public override visitFieldDeclarator(declaration: FieldDeclarator): void {
    const found = this.foundFlag;
    const matches = requireReference(declaration.getName()) === this.name;
    this.foundFlag = found || matches;
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    const found = this.foundFlag;
    const matches =
      requireReference(declaration.getName()) === this.name &&
      requireReference(declaration.getDescriptor()) === this.descriptor;
    this.foundFlag = found || matches;
  }
}

class LambdaParameterNamesVisitor extends AbstractNopDeclarationVisitor {
  private names: (string | null)[] | null = null;

  public init(): void {
    this.names = [];
  }

  public getNames(): (string | null)[] | null {
    return this.names;
  }

  public override visitFormalParameter(declaration: FormalParameter): void {
    requireReference(this.names).push(declaration.getName());
  }

  public override visitFormalParameters(declarations: FormalParameters): void {
    const iterator = declarations.iterator();
    while (iterator.hasNext()) {
      requireReference(iterator.next()).accept(this);
    }
  }
}

class JsrReturnAddressExpression extends NullExpression {
  public constructor() {
    super(PrimitiveType.TYPE_VOID);
  }

  public override toString(): string {
    return "JsrReturnAddressExpression{}";
  }
}

const JSR_RETURN_ADDRESS_EXPRESSION = new JsrReturnAddressExpression();

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.ByteCodeParser. */
export class ByteCodeParser {
  private readonly memberVisitor = new MemberVisitor();
  private readonly searchFirstLineNumberVisitor = new SearchFirstLineNumberVisitor();
  private readonly eraseTypeArgumentVisitor = new EraseTypeArgumentVisitor();
  private readonly lambdaParameterNamesVisitor = new LambdaParameterNamesVisitor();
  private readonly renameLocalVariablesVisitor = new RenameLocalVariablesVisitor();
  private typeMaker: TypeMaker;
  private localVariableMaker: LocalVariableMaker;
  protected genericTypesSupported: boolean;
  private internalTypeName: string | null;
  private typeParametersToTypeArgumentsBinder: AbstractTypeParametersToTypeArgumentsBinder;
  private attributeBootstrapMethods: AttributeBootstrapMethods | null;
  private bodyDeclaration: ClassFileBodyDeclaration;
  private typeBounds: Map<string | null, BaseType | null> | null;
  private returnedType: Type | null;

  public constructor(
    typeMaker: TypeMaker,
    localVariableMaker: LocalVariableMaker,
    classFile: ClassFile,
    bodyDeclaration: ClassFileBodyDeclaration,
    comd: ClassFileConstructorOrMethodDeclaration,
  ) {
    this.typeMaker = typeMaker;
    this.localVariableMaker = localVariableMaker;
    const resolvedClassFile = requireReference(classFile);
    this.genericTypesSupported = resolvedClassFile.getMajorVersion() >= 49;
    this.internalTypeName = resolvedClassFile.getInternalTypeName();
    this.attributeBootstrapMethods =
      resolvedClassFile.getAttribute<AttributeBootstrapMethods>("BootstrapMethods");
    this.bodyDeclaration = bodyDeclaration;
    const resolvedComd = requireReference(comd);
    this.returnedType = resolvedComd.getReturnedType();
    this.typeBounds = resolvedComd.getTypeBounds();

    if (this.genericTypesSupported) {
      this.typeParametersToTypeArgumentsBinder =
        new Java5TypeParametersToTypeArgumentsBinder(
          typeMaker,
          this.internalTypeName as string,
          resolvedComd,
        );
    } else {
      this.typeParametersToTypeArgumentsBinder =
        new JavaTypeParametersToTypeArgumentsBinder();
    }
  }

  public parse(
    basicBlock: BasicBlock,
    statements: Statements,
    stack: DefaultStack<Expression>,
  ): void {
    const resolvedBasicBlock = requireReference(basicBlock);
    const cfg = resolvedBasicBlock.getControlFlowGraph();
    const fromOffset = resolvedBasicBlock.getFromOffset();
    const toOffset = resolvedBasicBlock.getToOffset();
    const resolvedCfg = requireReference(cfg);
    const method = requireReference(resolvedCfg.getMethod());
    const constants = method.getConstants();
    const codeAttribute = requireReference(
      method.getAttribute<AttributeCode>("Code"),
    );
    const code = codeAttribute.getCode();
    const syntheticFlag =
      (method.getAccessFlags() & DeclarationFlag.SYNTHETIC) !== 0;

    for (let offset = fromOffset; offset < toOffset; offset++) {
      let opcode = readByte(requireReference(code), offset) & 255;
      const lineNumber = syntheticFlag
        ? UNKNOWN_LINE_NUMBER
        : resolvedCfg.getLineNumber(offset);

      switch (opcode) {
        case 0:
          break;
        case 1:
          pushExpression(
            stack,
            new NullExpression(lineNumber, ObjectType.TYPE_UNDEFINED_OBJECT),
          );
          break;
        case 2:
          pushExpression(
            stack,
            new IntegerConstantExpression(
              lineNumber,
              PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE,
              -1,
            ),
          );
          break;
        case 3:
        case 4:
          pushExpression(
            stack,
            new IntegerConstantExpression(
              lineNumber,
              PrimitiveType.MAYBE_BOOLEAN_TYPE,
              opcode - 3,
            ),
          );
          break;
        case 5:
        case 6:
        case 7:
        case 8:
          pushExpression(
            stack,
            new IntegerConstantExpression(
              lineNumber,
              PrimitiveType.MAYBE_BYTE_TYPE,
              opcode - 3,
            ),
          );
          break;
        case 9:
        case 10:
          pushExpression(
            stack,
            new LongConstantExpression(lineNumber, BigInt(opcode - 9)),
          );
          break;
        case 11:
        case 12:
        case 13:
          pushExpression(
            stack,
            new FloatConstantExpression(lineNumber, opcode - 11),
          );
          break;
        case 14:
        case 15:
          pushExpression(
            stack,
            new DoubleConstantExpression(lineNumber, opcode - 14),
          );
          break;
        case 16: {
          const unsignedValue = readByte(requireReference(code), ++offset);
          const value = unsignedValue >= 128 ? unsignedValue - 256 : unsignedValue;
          pushExpression(
            stack,
            new IntegerConstantExpression(
              lineNumber,
              PrimitiveTypeUtil.getPrimitiveTypeFromValue(value),
              value,
            ),
          );
          break;
        }
        case 17: {
          const unsignedValue =
            (readByte(requireReference(code), ++offset) << 8) |
            readByte(requireReference(code), ++offset);
          const value =
            unsignedValue >= 0x8000
              ? unsignedValue - 0x10000
              : unsignedValue;
          pushExpression(
            stack,
            new IntegerConstantExpression(
              lineNumber,
              PrimitiveTypeUtil.getPrimitiveTypeFromValue(value),
              value,
            ),
          );
          break;
        }
        case 18: {
          const index = readByte(requireReference(code), ++offset);
          const resolvedConstants = requireReference(constants);
          this.parseLDC(
            stack,
            resolvedConstants,
            lineNumber,
            resolvedConstants.getConstant(index),
          );
          break;
        }
        case 19:
        case 20: {
          const index =
            (readByte(requireReference(code), ++offset) << 8) |
            readByte(requireReference(code), ++offset);
          const resolvedConstants = requireReference(constants);
          this.parseLDC(
            stack,
            resolvedConstants,
            lineNumber,
            resolvedConstants.getConstant(index),
          );
          break;
        }
        case 21: {
          const index = readByte(requireReference(code), ++offset) & 255;
          const localVariable = requireReference(
            this.localVariableMaker,
          ).getLocalVariable(index, offset);
          ByteCodeParser.parseILOAD(
            statements,
            stack,
            lineNumber,
            offset,
            localVariable,
          );
          break;
        }
        case 22:
        case 23:
        case 24: {
          const index = readByte(requireReference(code), ++offset) & 255;
          const localVariable = requireReference(
            this.localVariableMaker,
          ).getLocalVariable(index, offset);
          pushExpression(
            stack,
            new ClassFileLocalVariableReferenceExpression(
              lineNumber,
              offset,
              localVariable,
            ),
          );
          break;
        }
        case 25: {
          const index = readByte(requireReference(code), ++offset) & 255;
          const localVariable = requireReference(
            this.localVariableMaker,
          ).getLocalVariable(index, offset);
          if (
            index === 0 &&
            (method.getAccessFlags() & DeclarationFlag.STATIC) === 0
          ) {
            pushExpression(
              stack,
              new ThisExpression(
                lineNumber,
                requireReference(localVariable).getType(),
              ),
            );
          } else {
            pushExpression(
              stack,
              new ClassFileLocalVariableReferenceExpression(
                lineNumber,
                offset,
                localVariable,
              ),
            );
          }
          break;
        }
        case 26:
        case 27:
        case 28:
        case 29: {
          const localVariable = requireReference(
            this.localVariableMaker,
          ).getLocalVariable(opcode - 26, offset);
          ByteCodeParser.parseILOAD(
            statements,
            stack,
            lineNumber,
            offset,
            localVariable,
          );
          break;
        }
        case 30:
        case 31:
        case 32:
        case 33: {
          const localVariable = requireReference(
            this.localVariableMaker,
          ).getLocalVariable(opcode - 30, offset);
          pushExpression(
            stack,
            new ClassFileLocalVariableReferenceExpression(
              lineNumber,
              offset,
              localVariable,
            ),
          );
          break;
        }
        case 34:
        case 35:
        case 36:
        case 37: {
          const localVariable = requireReference(
            this.localVariableMaker,
          ).getLocalVariable(opcode - 34, offset);
          pushExpression(
            stack,
            new ClassFileLocalVariableReferenceExpression(
              lineNumber,
              offset,
              localVariable,
            ),
          );
          break;
        }
        case 38:
        case 39:
        case 40:
        case 41: {
          const localVariable = requireReference(
            this.localVariableMaker,
          ).getLocalVariable(opcode - 38, offset);
          pushExpression(
            stack,
            new ClassFileLocalVariableReferenceExpression(
              lineNumber,
              offset,
              localVariable,
            ),
          );
          break;
        }
        case 42: {
          const localVariable = requireReference(
            this.localVariableMaker,
          ).getLocalVariable(0, offset);
          if ((method.getAccessFlags() & DeclarationFlag.STATIC) === 0) {
            pushExpression(
              stack,
              new ThisExpression(
                lineNumber,
                requireReference(localVariable).getType(),
              ),
            );
          } else {
            pushExpression(
              stack,
              new ClassFileLocalVariableReferenceExpression(
                lineNumber,
                offset,
                localVariable,
              ),
            );
          }
          break;
        }
        case 43:
        case 44:
        case 45: {
          const localVariable = requireReference(
            this.localVariableMaker,
          ).getLocalVariable(opcode - 42, offset);
          pushExpression(
            stack,
            new ClassFileLocalVariableReferenceExpression(
              lineNumber,
              offset,
              localVariable,
            ),
          );
          break;
        }
        case 46:
        case 47:
        case 48:
        case 49:
        case 50:
        case 51:
        case 52:
        case 53: {
          const resolvedStack = requireReference(stack);
          const indexReference = resolvedStack.pop();
          const arrayReference = resolvedStack.pop();
          resolvedStack.push(
            new ArrayExpression(
              lineNumber,
              arrayReference,
              indexReference,
            ),
          );
          break;
        }
        case 54:
        case 55:
        case 56:
        case 57: {
          const index = readByte(requireReference(code), ++offset) & 255;
          const valueReference = requireReference(stack).pop();
          const localVariable = this.getLocalVariableInAssignment(
            index,
            offset + 2,
            valueReference,
          );
          this.parseSTORE(
            statements,
            stack,
            lineNumber,
            offset,
            localVariable,
            valueReference,
          );
          break;
        }
        case 58: {
          const index = readByte(requireReference(code), ++offset) & 255;
          const valueReference = requireReference(stack).pop();
          const localVariable = this.getLocalVariableInAssignment(
            index,
            offset + 1,
            valueReference,
          );
          this.parseASTORE(
            statements,
            stack,
            lineNumber,
            offset,
            localVariable,
            valueReference,
          );
          break;
        }
        case 59:
        case 60:
        case 61:
        case 62:
        case 63:
        case 64:
        case 65:
        case 66:
        case 67:
        case 68:
        case 69:
        case 70:
        case 71:
        case 72:
        case 73:
        case 74: {
          const index = opcode <= 62
            ? opcode - 59
            : opcode <= 66
              ? opcode - 63
              : opcode <= 70
                ? opcode - 67
                : opcode - 71;
          const valueReference = requireReference(stack).pop();
          const localVariable = this.getLocalVariableInAssignment(
            index,
            offset + 1,
            valueReference,
          );
          this.parseSTORE(
            statements,
            stack,
            lineNumber,
            offset,
            localVariable,
            valueReference,
          );
          break;
        }
        case 75:
        case 76:
        case 77:
        case 78: {
          const valueReference = requireReference(stack).pop();
          const localVariable = this.getLocalVariableInAssignment(
            opcode - 75,
            offset + 1,
            valueReference,
          );
          this.parseASTORE(
            statements,
            stack,
            lineNumber,
            offset,
            localVariable,
            valueReference,
          );
          break;
        }
        case 79: {
          const resolvedStack = requireReference(stack);
          const valueReference = resolvedStack.pop();
          const indexReference = resolvedStack.pop();
          const arrayReference = resolvedStack.pop();
          const arrayType = requireReference(
            requireReference(arrayReference).getType(),
          );
          const assignmentType = arrayType.createType(
            arrayType.getDimension() - 1,
          );
          const statement = new ExpressionStatement(
            new BinaryOperatorExpression(
              lineNumber,
              assignmentType,
              new ArrayExpression(
                lineNumber,
                arrayReference,
                indexReference,
              ),
              "=",
              valueReference,
              16,
            ),
          );
          requireReference(statements).add(statement);
          break;
        }
        case 80: {
          const resolvedStack = requireReference(stack);
          const valueReference = resolvedStack.pop();
          const indexReference = resolvedStack.pop();
          const arrayReference = resolvedStack.pop();
          const statement = new ExpressionStatement(
            new BinaryOperatorExpression(
              lineNumber,
              PrimitiveType.TYPE_LONG,
              new ArrayExpression(
                lineNumber,
                arrayReference,
                indexReference,
              ),
              "=",
              valueReference,
              16,
            ),
          );
          requireReference(statements).add(statement);
          break;
        }
        case 81: {
          const resolvedStack = requireReference(stack);
          const valueReference = resolvedStack.pop();
          const indexReference = resolvedStack.pop();
          const arrayReference = resolvedStack.pop();
          const statement = new ExpressionStatement(
            new BinaryOperatorExpression(
              lineNumber,
              PrimitiveType.TYPE_FLOAT,
              new ArrayExpression(
                lineNumber,
                arrayReference,
                indexReference,
              ),
              "=",
              valueReference,
              16,
            ),
          );
          requireReference(statements).add(statement);
          break;
        }
        case 82: {
          const resolvedStack = requireReference(stack);
          const valueReference = resolvedStack.pop();
          const indexReference = resolvedStack.pop();
          const arrayReference = resolvedStack.pop();
          const statement = new ExpressionStatement(
            new BinaryOperatorExpression(
              lineNumber,
              PrimitiveType.TYPE_DOUBLE,
              new ArrayExpression(
                lineNumber,
                arrayReference,
                indexReference,
              ),
              "=",
              valueReference,
              16,
            ),
          );
          requireReference(statements).add(statement);
          break;
        }
        case 83: {
          const resolvedStack = requireReference(stack);
          const valueReference = resolvedStack.pop();
          const indexReference = resolvedStack.pop();
          const arrayReference = resolvedStack.pop();
          const arrayType = requireReference(
            requireReference(arrayReference).getType(),
          );
          const assignmentType = arrayType.createType(
            arrayType.getDimension() > 0 ? arrayType.getDimension() - 1 : 0,
          );
          this.typeParametersToTypeArgumentsBinder
            .bindParameterTypesWithArgumentTypes(
              assignmentType,
              valueReference,
            );
          const statement = new ExpressionStatement(
            new BinaryOperatorExpression(
              lineNumber,
              assignmentType,
              new ArrayExpression(
                lineNumber,
                arrayReference,
                indexReference,
              ),
              "=",
              valueReference,
              16,
            ),
          );
          requireReference(statements).add(statement);
          break;
        }
        case 84: {
          const resolvedStack = requireReference(stack);
          const valueReference = resolvedStack.pop();
          const indexReference = resolvedStack.pop();
          const arrayReference = resolvedStack.pop();
          const statement = new ExpressionStatement(
            new BinaryOperatorExpression(
              lineNumber,
              PrimitiveType.TYPE_BYTE,
              new ArrayExpression(
                lineNumber,
                arrayReference,
                indexReference,
              ),
              "=",
              valueReference,
              16,
            ),
          );
          requireReference(statements).add(statement);
          break;
        }
        case 85: {
          const resolvedStack = requireReference(stack);
          const valueReference = resolvedStack.pop();
          const indexReference = resolvedStack.pop();
          const arrayReference = resolvedStack.pop();
          const statement = new ExpressionStatement(
            new BinaryOperatorExpression(
              lineNumber,
              PrimitiveType.TYPE_CHAR,
              new ArrayExpression(
                lineNumber,
                arrayReference,
                indexReference,
              ),
              "=",
              valueReference,
              16,
            ),
          );
          requireReference(statements).add(statement);
          break;
        }
        case 86: {
          const resolvedStack = requireReference(stack);
          const valueReference = resolvedStack.pop();
          const indexReference = resolvedStack.pop();
          const arrayReference = resolvedStack.pop();
          const statement = new ExpressionStatement(
            new BinaryOperatorExpression(
              lineNumber,
              PrimitiveType.TYPE_SHORT,
              new ArrayExpression(
                lineNumber,
                arrayReference,
                indexReference,
              ),
              "=",
              valueReference,
              16,
            ),
          );
          requireReference(statements).add(statement);
          break;
        }
        case 87:
        case 88: {
          const expression1 = requireReference(stack).pop();
          const resolvedExpression1 = requireReference(expression1);
          if (
            !resolvedExpression1.isLocalVariableReferenceExpression() &&
            !resolvedExpression1.isFieldReferenceExpression()
          ) {
            this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
              ObjectType.TYPE_OBJECT,
              resolvedExpression1,
            );
            requireReference(statements).add(
              new ExpressionStatement(resolvedExpression1),
            );
          }
          break;
        }
        case 89: {
          const resolvedStack = requireReference(stack);
          const expression1 = resolvedStack.pop();
          resolvedStack.push(expression1);
          resolvedStack.push(expression1);
          break;
        }
        case 90: {
          const resolvedStack = requireReference(stack);
          const expression1 = resolvedStack.pop();
          const expression2 = resolvedStack.pop();
          resolvedStack.push(expression1);
          resolvedStack.push(expression2);
          resolvedStack.push(expression1);
          break;
        }
        case 91: {
          const resolvedStack = requireReference(stack);
          const expression1 = resolvedStack.pop();
          const expression2 = resolvedStack.pop();
          const type2 = requireReference(expression2).getType();
          if (
            PrimitiveType.TYPE_LONG.equals(type2) ||
            PrimitiveType.TYPE_DOUBLE.equals(type2)
          ) {
            resolvedStack.push(expression1);
            resolvedStack.push(expression2);
            resolvedStack.push(expression1);
          } else {
            const expression3 = resolvedStack.pop();
            resolvedStack.push(expression1);
            resolvedStack.push(expression3);
            resolvedStack.push(expression2);
            resolvedStack.push(expression1);
          }
          break;
        }
        case 92: {
          const resolvedStack = requireReference(stack);
          const expression1 = resolvedStack.pop();
          const type1 = requireReference(expression1).getType();
          if (
            PrimitiveType.TYPE_LONG.equals(type1) ||
            PrimitiveType.TYPE_DOUBLE.equals(type1)
          ) {
            resolvedStack.push(expression1);
            resolvedStack.push(expression1);
          } else {
            const expression2 = resolvedStack.pop();
            resolvedStack.push(expression2);
            resolvedStack.push(expression1);
            resolvedStack.push(expression2);
            resolvedStack.push(expression1);
          }
          break;
        }
        case 93: {
          const resolvedStack = requireReference(stack);
          const expression1 = resolvedStack.pop();
          const expression2 = resolvedStack.pop();
          const type1 = requireReference(expression1).getType();
          if (
            PrimitiveType.TYPE_LONG.equals(type1) ||
            PrimitiveType.TYPE_DOUBLE.equals(type1)
          ) {
            resolvedStack.push(expression1);
            resolvedStack.push(expression2);
            resolvedStack.push(expression1);
          } else {
            const expression3 = resolvedStack.pop();
            resolvedStack.push(expression2);
            resolvedStack.push(expression1);
            resolvedStack.push(expression3);
            resolvedStack.push(expression2);
            resolvedStack.push(expression1);
          }
          break;
        }
        case 94: {
          const resolvedStack = requireReference(stack);
          const expression1 = resolvedStack.pop();
          const expression2 = resolvedStack.pop();
          const type1 = requireReference(expression1).getType();
          if (
            PrimitiveType.TYPE_LONG.equals(type1) ||
            PrimitiveType.TYPE_DOUBLE.equals(type1)
          ) {
            const type2 = requireReference(expression2).getType();
            if (
              PrimitiveType.TYPE_LONG.equals(type2) ||
              PrimitiveType.TYPE_DOUBLE.equals(type2)
            ) {
              resolvedStack.push(expression1);
              resolvedStack.push(expression2);
              resolvedStack.push(expression1);
            } else {
              const expression3 = resolvedStack.pop();
              resolvedStack.push(expression1);
              resolvedStack.push(expression3);
              resolvedStack.push(expression2);
              resolvedStack.push(expression1);
            }
          } else {
            const expression3 = resolvedStack.pop();
            const type3 = requireReference(expression3).getType();
            if (
              PrimitiveType.TYPE_LONG.equals(type3) ||
              PrimitiveType.TYPE_DOUBLE.equals(type3)
            ) {
              resolvedStack.push(expression2);
              resolvedStack.push(expression1);
              resolvedStack.push(expression3);
              resolvedStack.push(expression2);
              resolvedStack.push(expression1);
            } else {
              const expression4 = resolvedStack.pop();
              resolvedStack.push(expression2);
              resolvedStack.push(expression1);
              resolvedStack.push(expression4);
              resolvedStack.push(expression3);
              resolvedStack.push(expression2);
              resolvedStack.push(expression1);
            }
          }
          break;
        }
        case 95: {
          const resolvedStack = requireReference(stack);
          const expression1 = resolvedStack.pop();
          const expression2 = resolvedStack.pop();
          resolvedStack.push(expression1);
          resolvedStack.push(expression2);
          break;
        }
        case 96: {
          const resolvedStack = requireReference(stack);
          const expression2 = resolvedStack.pop();
          const expression1 = resolvedStack.pop();
          resolvedStack.push(
            this.newIntegerBinaryOperatorExpression(
              lineNumber, expression1, "+", expression2, 6,
            ),
          );
          break;
        }
        case 97:
        case 98:
        case 99:
        case 100:
        case 101:
        case 102:
        case 103:
        case 104:
        case 105:
        case 106:
        case 107:
        case 108:
        case 109:
        case 110:
        case 111:
        case 112:
        case 113:
        case 114:
        case 115: {
          const resolvedStack = requireReference(stack);
          const expression2 = resolvedStack.pop();
          const expression1 = resolvedStack.pop();
          const operator = opcode < 100 ? "+" : opcode < 104 ? "-" : opcode < 108 ? "*" : opcode < 112 ? "/" : "%";
          const priority = opcode < 104 ? 6 : 5;
          const kind = opcode & 3;
          const type = kind === 1
            ? PrimitiveType.TYPE_LONG
            : kind === 2
              ? PrimitiveType.TYPE_FLOAT
              : kind === 3
                ? PrimitiveType.TYPE_DOUBLE
                : PrimitiveType.TYPE_INT;
          resolvedStack.push(
            kind === 0
              ? this.newIntegerBinaryOperatorExpression(
                  lineNumber, expression1, operator, expression2, priority,
                )
              : new BinaryOperatorExpression(
                  lineNumber, type, expression1, operator, expression2, priority,
                ),
          );
          break;
        }
        case 116:
        case 117:
        case 118:
        case 119:
          pushExpression(
            stack,
            this.newPreArithmeticOperatorExpression(
              lineNumber, "-", requireReference(stack).pop(),
            ),
          );
          break;
        case 120:
        case 122:
        case 124: {
          const resolvedStack = requireReference(stack);
          const expression2 = resolvedStack.pop();
          const expression1 = resolvedStack.pop();
          const operator = opcode === 120 ? "<<" : opcode === 122 ? ">>" : ">>>";
          resolvedStack.push(
            opcode === 122
              ? new BinaryOperatorExpression(
                  lineNumber, PrimitiveType.TYPE_INT, expression1, operator, expression2, 7,
                )
              : this.newIntegerBinaryOperatorExpression(
                  lineNumber, expression1, operator, expression2, 7,
                ),
          );
          break;
        }
        case 121:
        case 123:
        case 125: {
          const resolvedStack = requireReference(stack);
          const expression2 = resolvedStack.pop();
          const expression1 = resolvedStack.pop();
          const operator = opcode === 121 ? "<<" : opcode === 123 ? ">>" : ">>>";
          resolvedStack.push(
            new BinaryOperatorExpression(
              lineNumber, PrimitiveType.TYPE_LONG, expression1, operator, expression2, 7,
            ),
          );
          break;
        }
        case 126:
        case 128:
        case 130: {
          const resolvedStack = requireReference(stack);
          const expression2 = resolvedStack.pop();
          const expression1 = resolvedStack.pop();
          const operator = opcode === 126 ? "&" : opcode === 128 ? "|" : "^";
          const priority = opcode === 126 ? 10 : opcode === 128 ? 12 : 11;
          resolvedStack.push(
            this.newIntegerOrBooleanBinaryOperatorExpression(
              lineNumber, expression1, operator, expression2, priority,
            ),
          );
          break;
        }
        case 127:
        case 129:
        case 131: {
          const resolvedStack = requireReference(stack);
          const expression2 = resolvedStack.pop();
          const expression1 = resolvedStack.pop();
          const operator = opcode === 127 ? "&" : opcode === 129 ? "|" : "^";
          const priority = opcode === 127 ? 10 : opcode === 129 ? 12 : 11;
          resolvedStack.push(
            new BinaryOperatorExpression(
              lineNumber, PrimitiveType.TYPE_LONG, expression1, operator, expression2, priority,
            ),
          );
          break;
        }
        case 132: {
          const localOffset = ++offset;
          const localVariable = requireReference(this.localVariableMaker).getLocalVariable(
            readByte(requireReference(code), localOffset) & 255,
            localOffset,
          );
          const count = (readByte(requireReference(code), ++offset) << 24) >> 24;
          this.parseIINC(
            statements, stack, lineNumber, localOffset, localVariable, count,
          );
          break;
        }
        case 133:
        case 134:
        case 135:
        case 138:
        case 141: {
          const type = opcode === 133
            ? PrimitiveType.TYPE_LONG
            : opcode === 134
              ? PrimitiveType.TYPE_FLOAT
              : opcode === 135 || opcode === 138 || opcode === 141
                ? PrimitiveType.TYPE_DOUBLE
                : PrimitiveType.TYPE_INT;
          pushExpression(
            stack,
            new CastExpression(
              lineNumber, type, requireReference(stack).pop(), false,
            ),
          );
          break;
        }
        case 136:
        case 137:
        case 139:
        case 140:
        case 142:
        case 143:
        case 144:
        case 145:
        case 146:
        case 147: {
          const type = opcode === 136 || opcode === 139 || opcode === 142
            ? PrimitiveType.TYPE_INT
            : opcode === 137 || opcode === 144
              ? PrimitiveType.TYPE_FLOAT
              : opcode === 140 || opcode === 143
                ? PrimitiveType.TYPE_LONG
                : opcode === 145
                  ? PrimitiveType.TYPE_BYTE
                  : opcode === 146
                    ? PrimitiveType.TYPE_CHAR
                    : PrimitiveType.TYPE_SHORT;
          pushExpression(
            stack,
            new CastExpression(
              lineNumber,
              type,
              ByteCodeParser.forceExplicitCastExpression(
                requireReference(stack).pop(),
              ),
            ),
          );
          break;
        }
        case 148:
        case 149:
        case 150:
        case 151:
        case 152: {
          const resolvedStack = requireReference(stack);
          const expression2 = resolvedStack.pop();
          const expression1 = resolvedStack.pop();
          resolvedStack.push(
            new ClassFileCmpExpression(lineNumber, expression1, expression2),
          );
          break;
        }
        case 153:
          this.parseIF(stack, lineNumber, resolvedBasicBlock, "!=", "==", 8);
          offset += 2;
          break;
        case 154:
          this.parseIF(stack, lineNumber, resolvedBasicBlock, "==", "!=", 8);
          offset += 2;
          break;
        case 155:
          this.parseIF(stack, lineNumber, resolvedBasicBlock, ">=", "<", 7);
          offset += 2;
          break;
        case 156:
          this.parseIF(stack, lineNumber, resolvedBasicBlock, "<", ">=", 7);
          offset += 2;
          break;
        case 157:
          this.parseIF(stack, lineNumber, resolvedBasicBlock, "<=", ">", 7);
          offset += 2;
          break;
        case 158:
          this.parseIF(stack, lineNumber, resolvedBasicBlock, ">", "<=", 7);
          offset += 2;
          break;
        case 159:
        case 165:
        case 160:
        case 166: {
          const resolvedStack = requireReference(stack);
          const expression2 = resolvedStack.pop();
          const expression1 = resolvedStack.pop();
          const equalsOpcode = opcode === 159 || opcode === 165;
          const operator = resolvedBasicBlock.mustInverseCondition()
            ? equalsOpcode ? "!=" : "=="
            : equalsOpcode ? "==" : "!=";
          resolvedStack.push(
            this.newIntegerOrBooleanComparisonOperatorExpression(
              lineNumber, expression1, operator, expression2, 9,
            ),
          );
          offset += 2;
          break;
        }
        case 161:
        case 162:
        case 163:
        case 164: {
          const resolvedStack = requireReference(stack);
          const expression2 = resolvedStack.pop();
          const expression1 = resolvedStack.pop();
          const direct = opcode === 161 ? "<" : opcode === 162 ? ">=" : opcode === 163 ? ">" : "<=";
          const inverse = opcode === 161 ? ">=" : opcode === 162 ? "<" : opcode === 163 ? "<=" : ">";
          resolvedStack.push(
            this.newIntegerComparisonOperatorExpression(
              lineNumber, expression1,
              resolvedBasicBlock.mustInverseCondition() ? inverse : direct,
              expression2, 8,
            ),
          );
          offset += 2;
          break;
        }
        case 168:
          requireReference(stack).push(JSR_RETURN_ADDRESS_EXPRESSION);
          offset += 2;
          break;
        case 167:
          offset += 2;
          break;
        case 169:
          offset++;
          break;
        case 170: {
          offset = (offset + 4) & 0xfffc;
          offset += 4;
          const low = (
            (readByte(requireReference(code), offset++) << 24) |
            (readByte(requireReference(code), offset++) << 16) |
            (readByte(requireReference(code), offset++) << 8) |
            readByte(requireReference(code), offset++)
          ) | 0;
          const high = (
            (readByte(requireReference(code), offset++) << 24) |
            (readByte(requireReference(code), offset++) << 16) |
            (readByte(requireReference(code), offset++) << 8) |
            readByte(requireReference(code), offset++)
          ) | 0;
          offset = (
            offset + Math.imul(4, ((high - low + 1) | 0)) - 1
          ) | 0;
          const condition = requireReference(stack).pop();
          const blocks = new DefaultList<SwitchStatementBlock | null>((high - low + 2) | 0);
          requireReference(statements).add(new SwitchStatement(condition, blocks));
          break;
        }
        case 171: {
          offset = (offset + 4) & 0xfffc;
          offset += 4;
          const count = (
            (readByte(requireReference(code), offset++) << 24) |
            (readByte(requireReference(code), offset++) << 16) |
            (readByte(requireReference(code), offset++) << 8) |
            readByte(requireReference(code), offset++)
          ) | 0;
          offset = (offset + Math.imul(8, count) - 1) | 0;
          const condition = requireReference(stack).pop();
          const blocks = new DefaultList<SwitchStatementBlock | null>((count + 1) | 0);
          requireReference(statements).add(new SwitchStatement(condition, blocks));
          break;
        }
        case 172:
        case 173:
        case 174:
        case 175:
        case 176:
          this.parseXRETURN(statements, stack, lineNumber);
          break;
        case 177:
          requireReference(statements).add(ReturnStatement.RETURN);
          break;
        case 178:
          this.parseGetStatic(
            stack,
            constants,
            lineNumber,
            ((readByte(requireReference(code), ++offset) << 8) |
              readByte(requireReference(code), ++offset)) >>> 0,
          );
          break;
        case 179:
          this.parsePutStatic(
            statements,
            stack,
            constants,
            lineNumber,
            ((readByte(requireReference(code), ++offset) << 8) |
              readByte(requireReference(code), ++offset)) >>> 0,
          );
          break;
        case 180:
          this.parseGetField(
            stack,
            constants,
            lineNumber,
            ((readByte(requireReference(code), ++offset) << 8) |
              readByte(requireReference(code), ++offset)) >>> 0,
          );
          break;
        case 181:
          this.parsePutField(
            statements,
            stack,
            constants,
            lineNumber,
            ((readByte(requireReference(code), ++offset) << 8) |
              readByte(requireReference(code), ++offset)) >>> 0,
          );
          break;
        case 182:
        case 183:
        case 184:
        case 185: {
          const constantMemberRef = ByteCodeParser.getConstantMemberRef(
            requireReference(constants),
            ((readByte(requireReference(code), ++offset) << 8) |
              readByte(requireReference(code), ++offset)) >>> 0,
          );
          let typeName = requireReference(
            requireReference(constants).getConstantTypeName(constantMemberRef.getClassIndex()),
          );
          const objectType = requireReference(this.typeMaker)
            .makeFromDescriptorOrInternalTypeName(typeName);
          const constantNameAndType = ByteCodeParser.getConstantNameAndType(
            requireReference(constants),
            constantMemberRef.getNameAndTypeIndex(),
          );
          const name = requireReference(
            requireReference(constants).getConstantUtf8(constantNameAndType.getNameIndex()),
          );
          const descriptor = requireReference(
            requireReference(constants).getConstantUtf8(constantNameAndType.getDescriptorIndex()),
          );
          const methodTypes = this.makeMethodTypes(
            objectType.getInternalName(),
            name,
            descriptor,
          );
          const parameters = this.extractParametersFromStack(
            statements,
            stack,
            methodTypes.parameterTypes,
          );

          if (opcode === 184) {
            const invocation = this.typeParametersToTypeArgumentsBinder
              .newMethodInvocationExpression(
                lineNumber,
                new ObjectTypeReferenceExpression(lineNumber, objectType),
                objectType,
                name,
                descriptor,
                methodTypes,
                parameters,
              );
            if (PrimitiveType.TYPE_VOID.equals(methodTypes.returnedType)) {
              this.typeParametersToTypeArgumentsBinder
                .bindParameterTypesWithArgumentTypes(
                  ObjectType.TYPE_OBJECT,
                  invocation,
                );
              requireReference(statements).add(
                new ExpressionStatement(invocation),
              );
            } else {
              requireReference(stack).push(invocation);
            }
            break;
          }

          let instance = requireReference(stack).pop();
          if (instance.isLocalVariableReferenceExpression()) {
            if (!(instance instanceof ClassFileLocalVariableReferenceExpression)) {
              throw javaError("ClassCastException");
            }
            instance.getLocalVariable().typeOnLeft(
              this.typeBounds as Map<string, BaseType>,
              objectType,
            );
          }
          if (opcode === 185) {
            offset += 2;
          }

          if (PrimitiveType.TYPE_VOID.equals(methodTypes.returnedType)) {
            if (opcode === 183 && name === "<init>") {
              if (instance.isNewExpression()) {
                if (!(instance instanceof ClassFileNewExpression)) {
                  throw javaError("ClassCastException");
                }
                this.typeParametersToTypeArgumentsBinder.updateNewExpression(
                  instance,
                  descriptor,
                  methodTypes,
                  parameters,
                );
              } else if (
                objectType.getDescriptor() === instance.getType().getDescriptor()
              ) {
                requireReference(statements).add(
                  new ExpressionStatement(
                    this.typeParametersToTypeArgumentsBinder
                      .newConstructorInvocationExpression(
                        lineNumber,
                        objectType,
                        descriptor,
                        methodTypes,
                        parameters,
                      ),
                  ),
                );
              } else {
                requireReference(statements).add(
                  new ExpressionStatement(
                    this.typeParametersToTypeArgumentsBinder
                      .newSuperConstructorInvocationExpression(
                        lineNumber,
                        objectType,
                        descriptor,
                        methodTypes,
                        parameters,
                      ),
                  ),
                );
              }
            } else {
              instance = this.typeParametersToTypeArgumentsBinder
                .newMethodInvocationExpression(
                  lineNumber,
                  this.getMethodInstanceReference(
                    instance,
                    objectType,
                    name,
                    descriptor,
                  ),
                  objectType,
                  name,
                  descriptor,
                  methodTypes,
                  parameters,
                );
              this.typeParametersToTypeArgumentsBinder
                .bindParameterTypesWithArgumentTypes(
                  ObjectType.TYPE_OBJECT,
                  instance,
                );
              requireReference(statements).add(
                new ExpressionStatement(instance),
              );
            }
          } else {
            if (
              opcode === 182 &&
              name === "toString" &&
              descriptor === "()Ljava/lang/String;"
            ) {
              typeName = requireReference(
                requireReference(constants).getConstantTypeName(constantMemberRef.getClassIndex()),
              );
              if (
                typeName === "java/lang/StringBuilder" ||
                typeName === "java/lang/StringBuffer"
              ) {
                requireReference(stack).push(
                  StringConcatenationUtil.create(instance, lineNumber, typeName),
                );
                break;
              }
            }
            requireReference(stack).push(
              this.typeParametersToTypeArgumentsBinder
                .newMethodInvocationExpression(
                  lineNumber,
                  this.getMethodInstanceReference(
                    instance,
                    objectType,
                    name,
                    descriptor,
                  ),
                  objectType,
                  name,
                  descriptor,
                  methodTypes,
                  parameters,
                ),
            );
          }
          break;
        }
        case 186:
          this.parseInvokeDynamic(
            statements,
            stack,
            constants,
            lineNumber,
            ((readByte(requireReference(code), ++offset) << 8) |
              readByte(requireReference(code), ++offset)) >>> 0,
          );
          offset += 2;
          break;
        case 187: {
          const typeName = requireReference(
            requireReference(constants).getConstantTypeName(
              ((readByte(requireReference(code), ++offset) << 8) |
                readByte(requireReference(code), ++offset)) >>> 0,
            ),
          );
          requireReference(stack).push(
            this.newNewExpression(lineNumber, typeName),
          );
          break;
        }
        case 188: {
          const type = requireReference(
            PrimitiveTypeUtil.getPrimitiveTypeFromTag(
              readByte(requireReference(code), ++offset) & 255,
            ),
          ).createType(1);
          requireReference(stack).push(
            new NewArray(lineNumber, type, requireReference(stack).pop()),
          );
          break;
        }
        case 189: {
          const typeName = requireReference(
            requireReference(constants).getConstantTypeName(
              ((readByte(requireReference(code), ++offset) << 8) |
                readByte(requireReference(code), ++offset)) >>> 0,
            ),
          );
          let type: Type;
          if (typeName.charAt(0) === "[") {
            const componentType = requireReference(this.typeMaker)
              .makeFromDescriptor(typeName);
            type = componentType.createType(componentType.getDimension() + 1);
          } else {
            type = requireReference(this.typeMaker)
              .makeFromInternalTypeName(typeName)
              .createType(1);
          }
          if (typeName.endsWith(ObjectType.TYPE_CLASS.getInternalName())) {
            if (!(type instanceof ObjectType)) {
              throw javaError("ClassCastException");
            }
            if (type.getTypeArguments() === null) {
              type = type.createType(
                WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
              );
            }
          }
          requireReference(stack).push(
            new NewArray(lineNumber, type, requireReference(stack).pop()),
          );
          break;
        }
        case 190:
          requireReference(stack).push(
            new LengthExpression(lineNumber, requireReference(stack).pop()),
          );
          break;
        case 191:
          requireReference(statements).add(
            new ThrowStatement(requireReference(stack).pop()),
          );
          break;
        case 192: {
          const typeName = requireReference(
            requireReference(constants).getConstantTypeName(
              ((readByte(requireReference(code), ++offset) << 8) |
                readByte(requireReference(code), ++offset)) >>> 0,
            ),
          );
          const type = requireReference(this.typeMaker)
            .makeFromDescriptorOrInternalTypeName(typeName);
          const expression = requireReference(requireReference(stack).peek());
          if (type.isObjectType() && expression.getType().isObjectType()) {
            if (!(type instanceof ObjectType)) {
              throw javaError("ClassCastException");
            }
            const expressionType = expression.getType();
            if (!(expressionType instanceof ObjectType)) {
              throw javaError("ClassCastException");
            }
            if (
              requireReference(this.typeMaker).isRawTypeAssignable(
                type,
                expressionType,
              )
            ) {
              break;
            }
          }
          if (expression.isCastExpression()) {
            if (!(expression instanceof CastExpression)) {
              throw javaError("ClassCastException");
            }
            expression.setType(type);
            break;
          }
          this.searchFirstLineNumberVisitor.init();
          expression.accept(this.searchFirstLineNumberVisitor);
          requireReference(stack).push(
            new CastExpression(
              this.searchFirstLineNumberVisitor.getLineNumber(),
              type,
              ByteCodeParser.forceExplicitCastExpression(
                requireReference(stack).pop(),
              ),
            ),
          );
          break;
        }
        case 193: {
          const typeName = requireReference(
            requireReference(constants).getConstantTypeName(
              ((readByte(requireReference(code), ++offset) << 8) |
                readByte(requireReference(code), ++offset)) >>> 0,
            ),
          );
          let type: Type | null = requireReference(this.typeMaker)
            .makeFromDescriptorOrInternalTypeName(typeName);
          if (type === null) {
            type = PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor(typeName);
          }
          requireReference(stack).push(
            new InstanceOfExpression(
              lineNumber,
              requireReference(stack).pop(),
              type as Type,
            ),
          );
          break;
        }
        case 194:
          requireReference(statements).add(
            new ClassFileMonitorEnterStatement(requireReference(stack).pop()),
          );
          break;
        case 195:
          requireReference(statements).add(
            new ClassFileMonitorExitStatement(requireReference(stack).pop()),
          );
          break;
        case 196: {
          opcode = readByte(requireReference(code), ++offset) & 255;
          const index = (
            (readByte(requireReference(code), ++offset) << 8) |
            readByte(requireReference(code), ++offset)
          ) >>> 0;
          if (opcode === 132) {
            const count = (
              ((readByte(requireReference(code), ++offset) << 8) |
                readByte(requireReference(code), ++offset)) << 16
            ) >> 16;
            this.parseIINC(
              statements,
              stack,
              lineNumber,
              offset,
              requireReference(this.localVariableMaker).getLocalVariable(
                index,
                offset,
              ),
              count,
            );
            break;
          }
          switch (opcode) {
            case 21: {
              const localVariable = requireReference(this.localVariableMaker)
                .getLocalVariable(index, offset + 4);
              ByteCodeParser.parseILOAD(
                statements,
                stack,
                offset,
                lineNumber,
                localVariable,
              );
              break;
            }
            case 22:
            case 23:
            case 24:
            case 25:
              requireReference(stack).push(
                new ClassFileLocalVariableReferenceExpression(
                  lineNumber,
                  offset,
                  requireReference(this.localVariableMaker).getLocalVariable(
                    index,
                    offset,
                  ),
                ),
              );
              break;
            case 54:
            case 55:
            case 56:
            case 57:
            case 58: {
              const value = requireReference(stack).pop();
              const localVariable = this.getLocalVariableInAssignment(
                index,
                offset + 4,
                value,
              );
              if (opcode === 58) {
                this.parseASTORE(
                  statements,
                  stack,
                  lineNumber,
                  offset,
                  localVariable,
                  value,
                );
              } else {
                const type = opcode === 54
                  ? localVariable.getType()
                  : opcode === 55
                    ? PrimitiveType.TYPE_LONG
                    : opcode === 56
                      ? PrimitiveType.TYPE_FLOAT
                      : PrimitiveType.TYPE_DOUBLE;
                requireReference(statements).add(
                  new ExpressionStatement(
                    new BinaryOperatorExpression(
                      lineNumber,
                      type,
                      new ClassFileLocalVariableReferenceExpression(
                        lineNumber,
                        offset,
                        localVariable,
                      ),
                      "=",
                      value,
                      16,
                    ),
                  ),
                );
              }
              break;
            }
            case 169:
              break;
          }
          break;
        }
        case 197: {
          const typeName = requireReference(
            requireReference(constants).getConstantTypeName(
              ((readByte(requireReference(code), ++offset) << 8) |
                readByte(requireReference(code), ++offset)) >>> 0,
            ),
          );
          const type = requireReference(this.typeMaker).makeFromDescriptor(typeName);
          let count = readByte(requireReference(code), ++offset) & 255;
          const dimensions = new Expressions(count);
          while (count-- > 0) {
            dimensions.add(requireReference(stack).pop());
          }
          ByteCodeParser.reverseExpressions(dimensions);
          requireReference(stack).push(
            new NewArray(lineNumber, type, dimensions),
          );
          break;
        }
        case 198:
        case 199: {
          const expression = requireReference(stack).pop();
          this.typeParametersToTypeArgumentsBinder
            .bindParameterTypesWithArgumentTypes(
              ObjectType.TYPE_OBJECT,
              expression,
            );
          const equalsOpcode = opcode === 198;
          const operator = resolvedBasicBlock.mustInverseCondition()
            ? equalsOpcode ? "!=" : "=="
            : equalsOpcode ? "==" : "!=";
          requireReference(stack).push(
            new BinaryOperatorExpression(
              lineNumber,
              PrimitiveType.TYPE_BOOLEAN,
              expression,
              operator,
              new NullExpression(
                expression.getLineNumber(),
                expression.getType(),
              ),
              9,
            ),
          );
          offset += 2;
          ByteCodeParser.checkStack(stack, requireReference(code), offset);
          break;
        }
        case 201:
          requireReference(stack).push(JSR_RETURN_ADDRESS_EXPRESSION);
          offset += 4;
          break;
        case 200:
          offset += 4;
          break;
      }
    }
  }

  private parseInvokeDynamic(
    statements: Statements,
    stack: DefaultStack<Expression>,
    constants: ConstantPool | null,
    lineNumber: number,
    index: number,
  ): void {
    const resolvedStatements = requireReference(statements);

    if (!resolvedStatements.isEmpty()) {
      const expression = requireReference(
        requireReference(resolvedStatements.getLast()).getExpression(),
      );
      if (expression.isMethodInvocationExpression()) {
        if (!(expression instanceof MethodInvocationExpression)) {
          throw javaError("ClassCastException");
        }
        if (
          requireReference(expression.getName()) === "getClass" &&
          requireReference(expression.getDescriptor()) === "()Ljava/lang/Class;" &&
          requireReference(expression.getInternalTypeName()) === "java/lang/Object"
        ) {
          resolvedStatements.removeLast();
        }
      }
    }

    const resolvedConstants = requireReference(constants);
    const constantMemberRef = ByteCodeParser.getConstantMemberRef(
      resolvedConstants,
      index,
    );
    const indyCnat = ByteCodeParser.getConstantNameAndType(
      resolvedConstants,
      constantMemberRef.getNameAndTypeIndex(),
    );
    const indyMethodName = resolvedConstants.getConstantUtf8(
      indyCnat.getNameIndex(),
    );
    const indyDescriptor = requireReference(
      resolvedConstants.getConstantUtf8(indyCnat.getDescriptorIndex()),
    );
    const indyMethodTypes = requireReference(this.typeMaker).makeMethodTypes(
      indyDescriptor,
    );
    const indyParameters = this.extractParametersFromStack(
      resolvedStatements,
      stack,
      indyMethodTypes.parameterTypes,
    );
    const bootstrapMethod = requireReference(
      readArrayElement(
        requireReference(this.attributeBootstrapMethods).getBootstrapMethods(),
        constantMemberRef.getClassIndex(),
      ),
    );
    const bootstrapArguments = bootstrapMethod.getBootstrapArguments();

    if (indyMethodName === "makeConcatWithConstants") {
      const recipe = requireReference(
        resolvedConstants.getConstantString(
          readNumberArrayElement(bootstrapArguments, 0),
        ),
      );
      pushExpression(
        stack,
        StringConcatenationUtil.create(recipe, indyParameters as BaseExpression),
      );
      return;
    }
    if (indyMethodName === "makeConcat") {
      pushExpression(
        stack,
        StringConcatenationUtil.create(requireReference(indyParameters)),
      );
      return;
    }

    const constantMethodType0 = castConstant(
      resolvedConstants.getConstant(
        readNumberArrayElement(bootstrapArguments, 0),
      ),
      ConstantMethodType,
    );
    const descriptor0 = requireReference(
      resolvedConstants.getConstantUtf8(constantMethodType0.getDescriptorIndex()),
    );
    const methodTypes0 = requireReference(this.typeMaker).makeMethodTypes(
      descriptor0,
    );
    const parameterCount = methodTypes0.parameterTypes === null
      ? 0
      : methodTypes0.parameterTypes.size();
    const constantMethodHandle1 = castConstant(
      resolvedConstants.getConstant(
        readNumberArrayElement(bootstrapArguments, 1),
      ),
      ConstantMethodHandle,
    );
    const constantMemberRef1 = ByteCodeParser.getConstantMemberRef(
      resolvedConstants,
      constantMethodHandle1.getReferenceIndex(),
    );
    const typeName = resolvedConstants.getConstantTypeName(
      constantMemberRef1.getClassIndex(),
    );
    const constantNameAndType1 = ByteCodeParser.getConstantNameAndType(
      resolvedConstants,
      constantMemberRef1.getNameAndTypeIndex(),
    );
    const name1 = resolvedConstants.getConstantUtf8(
      constantNameAndType1.getNameIndex(),
    );
    const descriptor1 = resolvedConstants.getConstantUtf8(
      constantNameAndType1.getDescriptorIndex(),
    );

    const resolvedTypeName = requireReference(typeName);
    if (resolvedTypeName === this.internalTypeName) {
      for (const methodDeclaration of requireReference(
        requireReference(this.bodyDeclaration).getMethodDeclarations(),
      )) {
        const resolvedMethodDeclaration = requireReference(methodDeclaration);
        const method = requireReference(resolvedMethodDeclaration.getMethod());
        if (
          (resolvedMethodDeclaration.getFlags() &
            (DeclarationFlag.SYNTHETIC | DeclarationFlag.PRIVATE)) ===
            (DeclarationFlag.SYNTHETIC | DeclarationFlag.PRIVATE) &&
          requireReference(method.getName()) === name1 &&
          requireReference(method.getDescriptor()) === descriptor1
        ) {
          if (!(resolvedMethodDeclaration instanceof ClassFileMethodDeclaration)) {
            throw javaError("ClassCastException");
          }
          const returnedType = indyMethodTypes.returnedType as Type;
          pushExpression(
            stack,
            new LambdaIdentifiersExpression(
              lineNumber,
              returnedType,
              returnedType,
              this.prepareLambdaParameterNames(
                resolvedMethodDeclaration.getFormalParameters(),
                parameterCount,
              ),
              this.prepareLambdaStatements(
                resolvedMethodDeclaration.getFormalParameters(),
                indyParameters,
                resolvedMethodDeclaration.getStatements(),
              ),
            ),
          );
          return;
        }
      }
    }

    const returnedType = indyMethodTypes.returnedType as Type;
    if (indyParameters === null) {
      const objectType = requireReference(this.typeMaker)
        .makeFromInternalTypeName(resolvedTypeName);
      const resolvedName1 = requireReference(name1);
      if (resolvedName1 === "<init>") {
        pushExpression(
          stack,
          new ConstructorReferenceExpression(
            lineNumber,
            returnedType,
            objectType,
            descriptor1 as string,
          ),
        );
      } else {
        pushExpression(
          stack,
          new MethodReferenceExpression(
            lineNumber,
            returnedType,
            new ObjectTypeReferenceExpression(lineNumber, objectType),
            resolvedTypeName,
            resolvedName1,
            descriptor1 as string,
          ),
        );
      }
      return;
    }

    if (indyParameters.isList()) {
      throw javaError("ClassCastException");
    }
    pushExpression(
      stack,
      new MethodReferenceExpression(
        lineNumber,
        returnedType,
        indyParameters as Expression,
        resolvedTypeName,
        name1 as string,
        descriptor1 as string,
      ),
    );
  }

  private prepareLambdaParameterNames(
    formalParameters: BaseFormalParameter | null,
    parameterCount: number,
  ): (string | null)[] | null {
    if (formalParameters === null || parameterCount === 0) {
      return null;
    }

    this.lambdaParameterNamesVisitor.init();
    formalParameters.accept(this.lambdaParameterNamesVisitor);
    const names = requireReference(this.lambdaParameterNamesVisitor.getNames());
    const fromIndex = (names.length - parameterCount) | 0;
    if (fromIndex < 0 || parameterCount > names.length) {
      throw javaError("IndexOutOfBoundsException");
    }
    return names.length === parameterCount
      ? names
      : names.slice(fromIndex, names.length);
  }

  private prepareLambdaStatements(
    formalParameters: BaseFormalParameter | null,
    indyParameters: BaseExpression | null,
    baseStatement: BaseStatement | null,
  ): BaseStatement | null {
    if (baseStatement !== null) {
      if (formalParameters !== null && indyParameters !== null) {
        const size = indyParameters.size();
        if (size > 0 && size <= formalParameters.size()) {
          const mapping = new Map<string | null, string | null>();
          let expression = requireReference(indyParameters.getFirst());
          if (expression.isLocalVariableReferenceExpression()) {
            const name = requireReference(formalParameters.getFirst()).getName();
            const newName = expression.getName();
            if (requireReference(name) !== newName) {
              mapping.set(name, newName);
            }
          }

          if (size > 1) {
            const formalParameterList = formalParameters.getList();
            const expressionList = indyParameters.getList();
            for (let index = 1; index < size; index++) {
              expression = requireReference(expressionList.get(index));
              if (expression.isLocalVariableReferenceExpression()) {
                const name = requireReference(
                  formalParameterList.get(index),
                ).getName();
                const newName = expression.getName();
                if (requireReference(name) !== newName) {
                  mapping.set(name, newName);
                }
              }
            }
          }

          if (mapping.size !== 0) {
            this.renameLocalVariablesVisitor.init(mapping);
            baseStatement.accept(this.renameLocalVariablesVisitor);
          }
        }
      }

      if (baseStatement.size() === 1) {
        const statement = requireReference(baseStatement.getFirst()) as Statement;
        if (
          statement.isReturnExpressionStatement() ||
          statement.isExpressionStatement()
        ) {
          return new LambdaExpressionStatement(statement.getExpression());
        }
      }
    }
    return baseStatement;
  }

  private extractParametersFromStack(
    statements: Statements,
    stack: DefaultStack<Expression>,
    parameterTypes: BaseType | null,
  ): BaseExpression | null {
    if (parameterTypes === null) return null;

    const parameterCount = parameterTypes.size();
    if (parameterCount === 0) return null;

    if (parameterCount === 1) {
      let parameter = requireReference(stack).pop();
      if (parameter.isNewArray()) {
        parameter = NewArrayMaker.make(statements, parameter);
      }
      return ByteCodeParser.checkIfLastStatementIsAMultiAssignment(
        statements,
        parameter,
      );
    }

    const parameters = new Expressions(parameterCount);
    for (let index = parameterCount - 1; index >= 0; index--) {
      let parameter = requireReference(stack).pop();
      if (parameter.isNewArray()) {
        parameter = NewArrayMaker.make(statements, parameter);
      }
      parameters.add(
        ByteCodeParser.checkIfLastStatementIsAMultiAssignment(
          statements,
          parameter,
        ),
      );
    }
    ByteCodeParser.reverseExpressions(parameters);
    return parameters;
  }

  private static checkIfLastStatementIsAMultiAssignment(
    statements: Statements,
    parameter: Expression,
  ): Expression {
    const resolvedStatements = requireReference(statements);
    if (!resolvedStatements.isEmpty()) {
      const expression = requireReference(
        requireReference(resolvedStatements.getLast()).getExpression(),
      );
      if (
        expression.isBinaryOperatorExpression() &&
        ByteCodeParser.getLastRightExpression(expression) === parameter
      ) {
        resolvedStatements.removeLast();
        return expression;
      }
    }
    return parameter;
  }

  private static reverseExpressions(expressions: Expressions): void {
    for (
      let left = 0, right = expressions.size() - 1;
      left < right;
      left++, right--
    ) {
      const value = expressions.get(left);
      expressions.set(left, expressions.get(right));
      expressions.set(right, value);
    }
  }

  private parseGetStatic(
    stack: DefaultStack<Expression>,
    constants: ConstantPool | null,
    lineNumber: number,
    index: number,
  ): void {
    const resolvedConstants = requireReference(constants);
    const memberReference = ByteCodeParser.getConstantMemberRef(
      resolvedConstants,
      index,
    );
    const typeName = requireReference(
      resolvedConstants.getConstantTypeName(memberReference.getClassIndex()),
    );
    const nameAndType = ByteCodeParser.getConstantNameAndType(
      resolvedConstants,
      memberReference.getNameAndTypeIndex(),
    );
    const name = requireReference(
      resolvedConstants.getConstantUtf8(nameAndType.getNameIndex()),
    );

    if (name === "TYPE" && typeName.startsWith("java/lang/")) {
      const primitiveType = new Map<string, Type>([
        ["java/lang/Boolean", PrimitiveType.TYPE_BOOLEAN],
        ["java/lang/Character", PrimitiveType.TYPE_CHAR],
        ["java/lang/Float", PrimitiveType.TYPE_FLOAT],
        ["java/lang/Double", PrimitiveType.TYPE_DOUBLE],
        ["java/lang/Byte", PrimitiveType.TYPE_BYTE],
        ["java/lang/Short", PrimitiveType.TYPE_SHORT],
        ["java/lang/Integer", PrimitiveType.TYPE_INT],
        ["java/lang/Long", PrimitiveType.TYPE_LONG],
        ["java/lang/Void", PrimitiveType.TYPE_VOID],
      ]).get(typeName);
      if (primitiveType !== undefined) {
        requireReference(stack).push(
          new TypeReferenceDotClassExpression(lineNumber, primitiveType),
        );
        return;
      }
    }

    const objectType = requireReference(this.typeMaker)
      .makeFromInternalTypeName(typeName);
    const descriptor = requireReference(
      resolvedConstants.getConstantUtf8(nameAndType.getDescriptorIndex()),
    );
    const type = this.makeFieldType(
      objectType.getInternalName(),
      name,
      descriptor,
    );
    const objectReference = new ObjectTypeReferenceExpression(
      lineNumber,
      objectType,
      requireReference(this.internalTypeName) !== typeName ||
        requireReference(this.localVariableMaker).containsName(name),
    );
    requireReference(stack).push(
      this.typeParametersToTypeArgumentsBinder.newFieldReferenceExpression(
        lineNumber,
        type,
        objectReference,
        objectType,
        name,
        descriptor,
      ),
    );
  }

  private parsePutStatic(
    statements: Statements,
    stack: DefaultStack<Expression>,
    constants: ConstantPool | null,
    lineNumber: number,
    index: number,
  ): void {
    const resolvedConstants = requireReference(constants);
    const memberReference = ByteCodeParser.getConstantMemberRef(
      resolvedConstants,
      index,
    );
    const typeName = requireReference(
      resolvedConstants.getConstantTypeName(memberReference.getClassIndex()),
    );
    const objectType = requireReference(this.typeMaker)
      .makeFromInternalTypeName(typeName);
    const nameAndType = ByteCodeParser.getConstantNameAndType(
      resolvedConstants,
      memberReference.getNameAndTypeIndex(),
    );
    const name = requireReference(
      resolvedConstants.getConstantUtf8(nameAndType.getNameIndex()),
    );
    const descriptor = requireReference(
      resolvedConstants.getConstantUtf8(nameAndType.getDescriptorIndex()),
    );
    const type = this.makeFieldType(
      objectType.getInternalName(),
      name,
      descriptor,
    );
    const valueReference = requireReference(stack).pop();
    const objectReference = new ObjectTypeReferenceExpression(
      lineNumber,
      objectType,
      requireReference(this.internalTypeName) !== typeName ||
        requireReference(this.localVariableMaker).containsName(name),
    );
    const fieldReference =
      this.typeParametersToTypeArgumentsBinder.newFieldReferenceExpression(
        lineNumber,
        type,
        objectReference,
        objectType,
        name,
        descriptor,
      );
    this.parsePUT(
      statements,
      stack,
      lineNumber,
      fieldReference,
      valueReference,
    );
  }

  private parseGetField(
    stack: DefaultStack<Expression>,
    constants: ConstantPool | null,
    lineNumber: number,
    index: number,
  ): void {
    const resolvedConstants = requireReference(constants);
    const memberReference = ByteCodeParser.getConstantMemberRef(
      resolvedConstants,
      index,
    );
    const typeName = requireReference(
      resolvedConstants.getConstantTypeName(memberReference.getClassIndex()),
    );
    const objectType = requireReference(this.typeMaker)
      .makeFromInternalTypeName(typeName);
    const nameAndType = ByteCodeParser.getConstantNameAndType(
      resolvedConstants,
      memberReference.getNameAndTypeIndex(),
    );
    const name = requireReference(
      resolvedConstants.getConstantUtf8(nameAndType.getNameIndex()),
    );
    const descriptor = requireReference(
      resolvedConstants.getConstantUtf8(nameAndType.getDescriptorIndex()),
    );
    const type = this.makeFieldType(
      objectType.getInternalName(),
      name,
      descriptor,
    );
    const objectReference = requireReference(stack).pop();
    requireReference(stack).push(
      this.typeParametersToTypeArgumentsBinder.newFieldReferenceExpression(
        lineNumber,
        type,
        this.getFieldInstanceReference(objectReference, objectType, name),
        objectType,
        name,
        descriptor,
      ),
    );
  }

  private parsePutField(
    statements: Statements,
    stack: DefaultStack<Expression>,
    constants: ConstantPool | null,
    lineNumber: number,
    index: number,
  ): void {
    const resolvedConstants = requireReference(constants);
    const memberReference = ByteCodeParser.getConstantMemberRef(
      resolvedConstants,
      index,
    );
    const typeName = requireReference(
      resolvedConstants.getConstantTypeName(memberReference.getClassIndex()),
    );
    const objectType = requireReference(this.typeMaker)
      .makeFromInternalTypeName(typeName);
    const nameAndType = ByteCodeParser.getConstantNameAndType(
      resolvedConstants,
      memberReference.getNameAndTypeIndex(),
    );
    const name = requireReference(
      resolvedConstants.getConstantUtf8(nameAndType.getNameIndex()),
    );
    const descriptor = requireReference(
      resolvedConstants.getConstantUtf8(nameAndType.getDescriptorIndex()),
    );
    const type = this.makeFieldType(
      objectType.getInternalName(),
      name,
      descriptor,
    );
    const valueReference = requireReference(stack).pop();
    const objectReference = requireReference(stack).pop();
    const fieldReference =
      this.typeParametersToTypeArgumentsBinder.newFieldReferenceExpression(
        lineNumber,
        type,
        this.getFieldInstanceReference(objectReference, objectType, name),
        objectType,
        name,
        descriptor,
      );
    this.parsePUT(
      statements,
      stack,
      lineNumber,
      fieldReference,
      valueReference,
    );
  }

  private parsePUT(
    statements: Statements,
    stack: DefaultStack<Expression>,
    lineNumber: number,
    fieldReference: FieldReferenceExpression,
    valueReference: Expression,
  ): void {
    let normalizedValueReference = valueReference;
    if (normalizedValueReference.isNewArray()) {
      normalizedValueReference = NewArrayMaker.make(
        statements,
        normalizedValueReference,
      );
    }

    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      fieldReference.getType(),
      normalizedValueReference,
    );

    if (
      normalizedValueReference.getLineNumber() === lineNumber &&
      normalizedValueReference.isBinaryOperatorExpression()
    ) {
      const leftReference = requireReference(
        normalizedValueReference.getLeftExpression(),
      );
      if (leftReference.isFieldReferenceExpression()) {
        if (!(leftReference instanceof FieldReferenceExpression)) {
          throw javaError("ClassCastException");
        }
        if (
          leftReference.getName() === fieldReference.getName() &&
          ByteCodeParser.typesEqual(
            requireReference(leftReference.getExpression()).getType(),
            requireReference(fieldReference.getExpression()).getType(),
          )
        ) {
          if (!(normalizedValueReference instanceof BinaryOperatorExpression)) {
            throw javaError("ClassCastException");
          }
          const binaryExpression = normalizedValueReference;
          let expression: Expression;
          switch (requireReference(binaryExpression.getOperator())) {
            case "*":
            case "/":
            case "%":
            case "<<":
            case ">>":
            case ">>>":
            case "&":
            case "^":
            case "|":
              expression = ByteCodeParser.createCompoundAssignment(
                binaryExpression,
                `${binaryExpression.getOperator()}=`,
              );
              break;
            case "=":
              expression = binaryExpression;
              break;
            case "+":
              if (
                ByteCodeParser.isPositiveOne(
                  requireReference(binaryExpression.getRightExpression()),
                )
              ) {
                expression = this.createFieldArithmeticOperatorExpression(
                  stack,
                  fieldReference,
                  normalizedValueReference,
                  binaryExpression,
                  "++",
                );
              } else if (
                ByteCodeParser.isNegativeOne(
                  requireReference(binaryExpression.getRightExpression()),
                )
              ) {
                expression = this.createFieldArithmeticOperatorExpression(
                  stack,
                  fieldReference,
                  normalizedValueReference,
                  binaryExpression,
                  "--",
                );
              } else {
                expression = ByteCodeParser.createCompoundAssignment(
                  binaryExpression,
                  "+=",
                );
              }
              break;
            case "-":
              if (
                ByteCodeParser.isPositiveOne(
                  requireReference(binaryExpression.getRightExpression()),
                )
              ) {
                expression = this.createFieldArithmeticOperatorExpression(
                  stack,
                  fieldReference,
                  normalizedValueReference,
                  binaryExpression,
                  "--",
                );
              } else if (
                ByteCodeParser.isPositiveOne(
                  requireReference(binaryExpression.getRightExpression()),
                )
              ) {
                expression = this.createFieldArithmeticOperatorExpression(
                  stack,
                  fieldReference,
                  normalizedValueReference,
                  binaryExpression,
                  "++",
                );
              } else {
                expression = ByteCodeParser.createCompoundAssignment(
                  binaryExpression,
                  "-=",
                );
              }
              break;
            default:
              throw javaError("RuntimeException", "Unexpected value expression");
          }

          const resolvedStack = requireReference(stack);
          if (
            !resolvedStack.isEmpty() &&
            resolvedStack.peek() === normalizedValueReference
          ) {
            resolvedStack.replace(normalizedValueReference, expression);
          } else {
            requireReference(statements).add(new ExpressionStatement(expression));
          }
          return;
        }
      }
    }

    this.createAssignment(
      statements,
      stack,
      lineNumber,
      fieldReference,
      normalizedValueReference,
    );
  }

  private createFieldArithmeticOperatorExpression(
    stack: DefaultStack<Expression>,
    fieldReference: FieldReferenceExpression,
    valueReference: Expression,
    binaryExpression: BinaryOperatorExpression,
    operator: string,
  ): Expression {
    if (ByteCodeParser.stackContainsFieldReference(stack, fieldReference)) {
      requireReference(stack).pop();
      requireReference(stack).push(valueReference);
      return this.newPostArithmeticOperatorExpression(
        binaryExpression.getLineNumber(),
        requireReference(binaryExpression.getLeftExpression()),
        operator,
      );
    }
    return this.newPreArithmeticOperatorExpression(
      binaryExpression.getLineNumber(),
      operator,
      requireReference(binaryExpression.getLeftExpression()),
    );
  }

  private static stackContainsFieldReference(
    stack: DefaultStack<Expression>,
    fieldReference: FieldReferenceExpression,
  ): boolean {
    const resolvedStack = requireReference(stack);
    if (resolvedStack.isEmpty()) return false;
    const expression = requireReference(resolvedStack.peek());
    if (!expression.isFieldReferenceExpression()) return false;
    if (!(expression instanceof FieldReferenceExpression)) {
      throw javaError("ClassCastException");
    }
    return (
      expression.getName() === fieldReference.getName() &&
      ByteCodeParser.typesEqual(
        requireReference(expression.getExpression()).getType(),
        requireReference(fieldReference.getExpression()).getType(),
      )
    );
  }

  private newNewExpression(
    lineNumber: number,
    internalTypeName: string,
  ): Expression {
    const objectType = requireReference(this.typeMaker)
      .makeFromInternalTypeName(internalTypeName);
    if (objectType.getQualifiedName() === null && objectType.getName() === null) {
      const typeDeclaration = requireReference(
        this.bodyDeclaration,
      ).getInnerTypeDeclaration(internalTypeName);
      if (typeDeclaration === null) {
        return new ClassFileNewExpression(lineNumber, ObjectType.TYPE_OBJECT);
      }
      if (typeDeclaration.isClassDeclaration()) {
        if (!(typeDeclaration instanceof ClassFileClassDeclaration)) {
          throw javaError("ClassCastException");
        }
        const declaration = typeDeclaration;
        const bodyDeclaration = requireReference(this.internalTypeName) === internalTypeName
          ? null
          : declaration.getBodyDeclaration();
        if (declaration.getInterfaces() !== null) {
          const interfaces = declaration.getInterfaces();
          if (interfaces !== null && !(interfaces instanceof ObjectType)) {
            throw javaError("ClassCastException");
          }
          return new ClassFileNewExpression(
            lineNumber,
            interfaces as ObjectType,
            bodyDeclaration,
            true,
          );
        }
        if (declaration.getSuperType() !== null) {
          return new ClassFileNewExpression(
            lineNumber,
            declaration.getSuperType() as ObjectType,
            bodyDeclaration,
            true,
          );
        }
        return new ClassFileNewExpression(
          lineNumber,
          ObjectType.TYPE_OBJECT,
          bodyDeclaration,
          true,
        );
      }
    }
    return new ClassFileNewExpression(lineNumber, objectType);
  }

  private getFieldInstanceReference(
    expression: Expression,
    objectType: ObjectType,
    name: string,
  ): Expression {
    const bodyDeclaration = requireReference(this.bodyDeclaration);
    if (
      bodyDeclaration.getFieldDeclarations() !== null &&
      expression.isThisExpression()
    ) {
      const internalName = requireReference(
        expression.getType(),
      ).getInternalName();
      if (requireReference(objectType.getInternalName()) !== internalName) {
        this.memberVisitor.init(name, null);
        for (const field of requireReference(
          bodyDeclaration.getFieldDeclarations(),
        )) {
          requireReference(
            requireReference(field).getFieldDeclarators(),
          ).accept(this.memberVisitor);
          if (this.memberVisitor.found()) {
            return new SuperExpression(
              expression.getLineNumber(),
              expression.getType(),
            );
          }
        }
      }
    }
    return expression;
  }

  private getMethodInstanceReference(
    expression: Expression,
    objectType: ObjectType,
    name: string,
    descriptor: string,
  ): Expression {
    const bodyDeclaration = requireReference(this.bodyDeclaration);
    if (
      bodyDeclaration.getMethodDeclarations() !== null &&
      expression.isThisExpression()
    ) {
      const internalName = requireReference(
        expression.getType(),
      ).getInternalName();
      if (requireReference(objectType.getInternalName()) !== internalName) {
        this.memberVisitor.init(name, descriptor);
        for (const method of requireReference(
          bodyDeclaration.getMethodDeclarations(),
        )) {
          requireReference(method).accept(this.memberVisitor);
          if (this.memberVisitor.found()) {
            return new SuperExpression(
              expression.getLineNumber(),
              expression.getType(),
            );
          }
        }
      }
    }
    return expression;
  }

  public static isAssertCondition(
    internalTypeName: string,
    basicBlock: BasicBlock,
  ): boolean {
    const resolvedBasicBlock = requireReference(basicBlock);
    const cfg = requireReference(resolvedBasicBlock.getControlFlowGraph());
    let offset = resolvedBasicBlock.getFromOffset();
    const toOffset = resolvedBasicBlock.getToOffset();
    if (((offset + 3) | 0) > toOffset) {
      return false;
    }

    const method = requireReference(cfg.getMethod());
    const code = requireReference(
      requireReference(method.getAttribute<AttributeCode>("Code")).getCode(),
    );
    if ((readByte(code, offset) & 255) !== 178) {
      return false;
    }

    const constants = requireReference(method.getConstants());
    const constantMemberRef = ByteCodeParser.getConstantMemberRef(
      constants,
      ((readByte(code, ++offset) << 8) | readByte(code, ++offset)) >>> 0,
    );
    const constantNameAndType = ByteCodeParser.getConstantNameAndType(
      constants,
      constantMemberRef.getNameAndTypeIndex(),
    );
    const name = constants.getConstantUtf8(
      constantNameAndType.getNameIndex(),
    );
    if (name !== "$assertionsDisabled") {
      return false;
    }
    const descriptor = constants.getConstantUtf8(
      constantNameAndType.getDescriptorIndex(),
    );
    if (descriptor !== "Z") {
      return false;
    }
    const typeName = constants.getConstantTypeName(
      constantMemberRef.getClassIndex(),
    );
    return requireReference(internalTypeName) === typeName;
  }

  public static getExceptionLocalVariableIndex(
    basicBlock: BasicBlock,
  ): number {
    const resolvedBasicBlock = requireReference(basicBlock);
    const cfg = requireReference(resolvedBasicBlock.getControlFlowGraph());
    let offset = resolvedBasicBlock.getFromOffset();
    const toOffset = resolvedBasicBlock.getToOffset();
    if (((offset + 1) | 0) > toOffset) {
      return -1;
    }

    const method = requireReference(cfg.getMethod());
    const code = requireReference(
      requireReference(method.getAttribute<AttributeCode>("Code")).getCode(),
    );
    const opcode = readByte(code, offset) & 255;
    switch (opcode) {
      case 58:
        return readByte(code, ++offset) & 255;
      case 75:
      case 76:
      case 77:
      case 78:
        return (opcode - 75) | 0;
      case 87:
      case 88:
        return -1;
      default:
        return -1;
    }
  }

  private static checkStack(
    stack: DefaultStack<Expression>,
    code: Uint8Array,
    offset: number,
  ): void {
    const resolvedStack = requireReference(stack);
    if (resolvedStack.size() > 1 && offset < code.length) {
      const opcode = readByte(requireReference(code), offset + 1) & 255;
      if (opcode === 87 || opcode === 176) {
        const condition = resolvedStack.pop();
        resolvedStack.push(resolvedStack.peek());
        resolvedStack.push(condition);
      }
    }
  }

  private makeFieldType(
    internalTypeName: string,
    fieldName: string,
    descriptor: string,
  ): Type {
    let type = requireReference(this.typeMaker).makeFieldType(
      internalTypeName,
      fieldName,
      descriptor,
    );
    if (!this.genericTypesSupported) {
      this.eraseTypeArgumentVisitor.init();
      type.acceptTypeVisitor(this.eraseTypeArgumentVisitor);
      type = requireReference(this.eraseTypeArgumentVisitor.getBaseType()) as Type;
    }
    return type;
  }

  private makeMethodTypes(
    internalTypeName: string,
    methodName: string,
    descriptor: string,
  ): MethodTypes {
    let methodTypes = requireReference(this.typeMaker).makeMethodTypes(
      internalTypeName,
      methodName,
      descriptor,
    );
    if (!this.genericTypesSupported) {
      const erasedMethodTypes = new MethodTypes();
      if (methodTypes.parameterTypes !== null) {
        this.eraseTypeArgumentVisitor.init();
        methodTypes.parameterTypes.acceptTypeVisitor(
          this.eraseTypeArgumentVisitor,
        );
        erasedMethodTypes.parameterTypes =
          this.eraseTypeArgumentVisitor.getBaseType();
      }
      this.eraseTypeArgumentVisitor.init();
      requireReference(methodTypes.returnedType).acceptTypeVisitor(
        this.eraseTypeArgumentVisitor,
      );
      erasedMethodTypes.returnedType = requireReference(
        this.eraseTypeArgumentVisitor.getBaseType(),
      ) as Type;
      if (methodTypes.exceptionTypes !== null) {
        this.eraseTypeArgumentVisitor.init();
        methodTypes.exceptionTypes.acceptTypeVisitor(
          this.eraseTypeArgumentVisitor,
        );
        erasedMethodTypes.exceptionTypes =
          this.eraseTypeArgumentVisitor.getBaseType();
      }
      methodTypes = erasedMethodTypes;
    }
    return methodTypes;
  }

  private static getConstantMemberRef(
    constants: ConstantPool | null,
    index: number,
  ): ConstantMemberRef {
    return castConstant(
      requireReference(constants).getConstant(index),
      ConstantMemberRef,
    );
  }

  private static getConstantNameAndType(
    constants: ConstantPool | null,
    index: number,
  ): ConstantNameAndType {
    return castConstant(
      requireReference(constants).getConstant(index),
      ConstantNameAndType,
    );
  }

  private static parseILOAD(
    statements: Statements,
    stack: DefaultStack<Expression>,
    lineNumber: number,
    offset: number,
    localVariable: AbstractLocalVariable,
  ): void {
    const resolvedStatements = requireReference(statements);

    if (!resolvedStatements.isEmpty()) {
      const expression = requireReference(
        requireReference(resolvedStatements.getLast()).getExpression(),
      );

      if (
        expression.getLineNumber() === lineNumber &&
        expression.isPreOperatorExpression() &&
        requireReference(expression.getExpression())
          .isLocalVariableReferenceExpression()
      ) {
        const nestedExpression = requireReference(expression.getExpression());
        if (!(nestedExpression instanceof ClassFileLocalVariableReferenceExpression)) {
          throw javaError("ClassCastException");
        }

        if (nestedExpression.getLocalVariable() === localVariable) {
          resolvedStatements.removeLast();
          pushExpression(stack, expression);
          return;
        }
      }
    }

    pushExpression(
      stack,
      new ClassFileLocalVariableReferenceExpression(
        lineNumber,
        offset,
        localVariable,
      ),
    );
  }

  private getLocalVariableInAssignment(
    index: number,
    offset: number,
    value: Expression,
  ): AbstractLocalVariable {
    let valueType = requireReference(value).getType();
    const maker = requireReference(this.localVariableMaker);
    const typeBounds = this.typeBounds as Map<string, BaseType>;

    if (value.isNullExpression()) {
      return maker.getLocalVariableInNullAssignment(index, offset, valueType);
    }

    if (value.isLocalVariableReferenceExpression()) {
      if (!(value instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }
      const valueLocalVariable = requireReference(value.getLocalVariable());
      const localVariable = maker.getLocalVariableInAssignment(
        typeBounds,
        index,
        offset,
        valueLocalVariable,
      );
      valueLocalVariable.variableOnLeft(typeBounds, localVariable);
      return localVariable;
    }

    if (value.isMethodInvocationExpression()) {
      if (valueType.isObjectType()) {
        if (!(valueType instanceof ObjectType)) {
          throw javaError("ClassCastException");
        }
        valueType = valueType.createType(null);
      } else if (valueType.isGenericType()) {
        valueType = ObjectType.TYPE_UNDEFINED_OBJECT;
      }
    }

    return maker.getLocalVariableInAssignment(
      typeBounds,
      index,
      offset,
      valueType,
    );
  }

  private parseSTORE(
    statements: Statements,
    stack: DefaultStack<Expression>,
    lineNumber: number,
    offset: number,
    localVariable: AbstractLocalVariable,
    valueReference: Expression,
  ): void {
    const variableReference = new ClassFileLocalVariableReferenceExpression(
      lineNumber,
      offset,
      localVariable,
    );

    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      variableReference.getType(),
      valueReference,
    );

    if (
      valueReference.getLineNumber() === lineNumber &&
      valueReference.isBinaryOperatorExpression() &&
      requireReference(valueReference.getLeftExpression())
        .isLocalVariableReferenceExpression()
    ) {
      if (!(valueReference instanceof BinaryOperatorExpression)) {
        throw javaError("ClassCastException");
      }
      const leftReference = requireReference(valueReference.getLeftExpression());
      if (!(leftReference instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }

      if (leftReference.getLocalVariable() === localVariable) {
        let expression: Expression;
        const operator = requireReference(valueReference.getOperator());

        switch (operator) {
          case "*": expression = ByteCodeParser.createCompoundAssignment(valueReference, "*="); break;
          case "/": expression = ByteCodeParser.createCompoundAssignment(valueReference, "/="); break;
          case "%": expression = ByteCodeParser.createCompoundAssignment(valueReference, "%="); break;
          case "<<": expression = ByteCodeParser.createCompoundAssignment(valueReference, "<<="); break;
          case ">>": expression = ByteCodeParser.createCompoundAssignment(valueReference, ">>="); break;
          case ">>>": expression = ByteCodeParser.createCompoundAssignment(valueReference, ">>>="); break;
          case "&": expression = ByteCodeParser.createCompoundAssignment(valueReference, "&="); break;
          case "^": expression = ByteCodeParser.createCompoundAssignment(valueReference, "^="); break;
          case "|": expression = ByteCodeParser.createCompoundAssignment(valueReference, "|="); break;
          case "=": expression = valueReference; break;
          case "+":
            if (ByteCodeParser.isPositiveOne(valueReference.getRightExpression())) {
              expression = this.makeStoreIncrement(
                stack,
                localVariable,
                valueReference,
                "++",
              );
            } else if (ByteCodeParser.isNegativeOne(valueReference.getRightExpression())) {
              expression = this.makeStoreIncrement(
                stack,
                localVariable,
                valueReference,
                "--",
              );
            } else {
              expression = ByteCodeParser.createCompoundAssignment(valueReference, "+=");
            }
            break;
          case "-":
            if (ByteCodeParser.isPositiveOne(valueReference.getRightExpression())) {
              expression = this.makeStoreIncrement(
                stack,
                localVariable,
                valueReference,
                "--",
              );
            } else if (ByteCodeParser.isNegativeOne(valueReference.getRightExpression())) {
              expression = this.makeStoreIncrement(
                stack,
                localVariable,
                valueReference,
                "++",
              );
            } else {
              expression = ByteCodeParser.createCompoundAssignment(valueReference, "-=");
            }
            break;
          default:
            throw javaError("RuntimeException", "Unexpected value expression");
        }

        const resolvedStack = requireReference(stack);
        if (!resolvedStack.isEmpty() && resolvedStack.peek() === valueReference) {
          resolvedStack.replace(valueReference, expression);
        } else {
          requireReference(statements).add(new ExpressionStatement(expression));
        }
        return;
      }
    }

    this.createAssignment(
      statements,
      stack,
      lineNumber,
      variableReference,
      valueReference,
    );
  }

  private makeStoreIncrement(
    stack: DefaultStack<Expression>,
    localVariable: AbstractLocalVariable,
    valueReference: BinaryOperatorExpression,
    operator: string,
  ): Expression {
    if (ByteCodeParser.stackContainsLocalVariableReference(stack, localVariable)) {
      const resolvedStack = requireReference(stack);
      resolvedStack.pop();
      resolvedStack.push(valueReference);
      return this.newPostArithmeticOperatorExpression(
        valueReference.getLineNumber(),
        valueReference.getLeftExpression(),
        operator,
      );
    }

    return this.newPreArithmeticOperatorExpression(
      valueReference.getLineNumber(),
      operator,
      valueReference.getLeftExpression(),
    );
  }

  private static stackContainsLocalVariableReference(
    stack: DefaultStack<Expression>,
    localVariable: AbstractLocalVariable,
  ): boolean {
    const resolvedStack = requireReference(stack);
    if (resolvedStack.isEmpty()) return false;
    const expression = requireReference(resolvedStack.peek());
    if (!expression.isLocalVariableReferenceExpression()) return false;
    if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
      throw javaError("ClassCastException");
    }
    return expression.getLocalVariable() === localVariable;
  }

  private static createCompoundAssignment(
    expression: BinaryOperatorExpression,
    operator: string,
  ): Expression {
    expression.setOperator(operator);
    expression.setPriority(16);
    return expression;
  }

  private static isPositiveOne(expression: Expression): boolean {
    const value = requireReference(expression);
    if (value.isIntegerConstantExpression() && value.getIntegerValue() === 1) return true;
    if (value.isLongConstantExpression() && value.getLongValue() === 1n) return true;
    if (value.isFloatConstantExpression() && value.getFloatValue() === 1) return true;
    return value.isDoubleConstantExpression() && value.getDoubleValue() === 1;
  }

  private static isNegativeOne(expression: Expression): boolean {
    const value = requireReference(expression);
    if (value.isIntegerConstantExpression() && value.getIntegerValue() === -1) return true;
    if (value.isLongConstantExpression() && value.getLongValue() === -1n) return true;
    if (value.isFloatConstantExpression() && value.getFloatValue() === -1) return true;
    return value.isDoubleConstantExpression() && value.getDoubleValue() === -1;
  }

  private parseASTORE(
    statements: Statements,
    stack: DefaultStack<Expression>,
    lineNumber: number,
    offset: number,
    localVariable: AbstractLocalVariable,
    valueReference: Expression,
  ): void {
    const typeBounds = this.typeBounds as Map<string, BaseType>;
    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      requireReference(localVariable).getType(),
      valueReference,
    );
    localVariable.typeOnRight(typeBounds, valueReference.getType());

    const variableReference = new ClassFileLocalVariableReferenceExpression(
      lineNumber,
      offset,
      localVariable,
    );
    const oldValueReference = valueReference;
    let normalizedValueReference = valueReference;

    if (valueReference.isNewArray()) {
      normalizedValueReference = NewArrayMaker.make(statements, valueReference);
    }

    if (oldValueReference !== normalizedValueReference) {
      requireReference(stack).replace(
        oldValueReference,
        normalizedValueReference,
      );
    }

    this.createAssignment(
      statements,
      stack,
      lineNumber,
      variableReference,
      normalizedValueReference,
    );
  }

  private createAssignment(
    statements: Statements,
    stack: DefaultStack<Expression>,
    lineNumber: number,
    leftExpression: Expression,
    rightExpression: Expression,
  ): void {
    const resolvedStack = requireReference(stack);
    if (!resolvedStack.isEmpty() && resolvedStack.peek() === rightExpression) {
      resolvedStack.push(
        new BinaryOperatorExpression(
          lineNumber,
          leftExpression.getType(),
          leftExpression,
          "=",
          resolvedStack.pop(),
          16,
        ),
      );
      return;
    }

    const resolvedStatements = requireReference(statements);
    if (!resolvedStatements.isEmpty()) {
      const lastStatement = requireReference(resolvedStatements.getLast());

      if (lastStatement.isExpressionStatement()) {
        if (!(lastStatement instanceof ExpressionStatement)) {
          throw javaError("ClassCastException");
        }
        let lastExpression = requireReference(lastStatement.getExpression());

        if (lastExpression.isBinaryOperatorExpression()) {
          if (ByteCodeParser.getLastRightExpression(lastExpression) === rightExpression) {
            lastStatement.setExpression(
              new BinaryOperatorExpression(
                lineNumber,
                leftExpression.getType(),
                leftExpression,
                "=",
                lastExpression,
                16,
              ),
            );
            return;
          }

          if (
            lineNumber > 0 &&
            lastExpression.getLineNumber() === lineNumber &&
            ByteCodeParser.sameRuntimeClass(
              requireReference(lastExpression.getLeftExpression()),
              rightExpression,
            )
          ) {
            const previousLeft = requireReference(lastExpression.getLeftExpression());
            if (rightExpression.isLocalVariableReferenceExpression()) {
              if (
                !(previousLeft instanceof ClassFileLocalVariableReferenceExpression) ||
                !(rightExpression instanceof ClassFileLocalVariableReferenceExpression)
              ) {
                throw javaError("ClassCastException");
              }
              if (previousLeft.getLocalVariable() === rightExpression.getLocalVariable()) {
                lastStatement.setExpression(
                  new BinaryOperatorExpression(
                    lineNumber,
                    leftExpression.getType(),
                    leftExpression,
                    "=",
                    lastExpression,
                    16,
                  ),
                );
                return;
              }
            } else if (rightExpression.isFieldReferenceExpression()) {
              if (
                !(previousLeft instanceof FieldReferenceExpression) ||
                !(rightExpression instanceof FieldReferenceExpression)
              ) {
                throw javaError("ClassCastException");
              }
              if (
                previousLeft.getName() === rightExpression.getName() &&
                ByteCodeParser.typesEqual(
                  previousLeft.getExpression().getType(),
                  rightExpression.getExpression().getType(),
                )
              ) {
                lastStatement.setExpression(
                  new BinaryOperatorExpression(
                    lineNumber,
                    leftExpression.getType(),
                    leftExpression,
                    "=",
                    lastExpression,
                    16,
                  ),
                );
                return;
              }
            }
          }
        } else if (lastExpression.isPreOperatorExpression()) {
          if (
            ByteCodeParser.sameRuntimeClass(
              requireReference(lastExpression.getExpression()),
              rightExpression,
            )
          ) {
            const previousExpression = requireReference(lastExpression.getExpression());
            if (rightExpression.isLocalVariableReferenceExpression()) {
              if (
                !(previousExpression instanceof ClassFileLocalVariableReferenceExpression) ||
                !(rightExpression instanceof ClassFileLocalVariableReferenceExpression)
              ) {
                throw javaError("ClassCastException");
              }
              if (previousExpression.getLocalVariable() === rightExpression.getLocalVariable()) {
                rightExpression = this.newPreArithmeticOperatorExpression(
                  lastExpression.getLineNumber(),
                  lastExpression.getOperator(),
                  previousExpression,
                );
                resolvedStatements.removeLast();
              }
            } else if (rightExpression.isFieldReferenceExpression()) {
              if (
                !(previousExpression instanceof FieldReferenceExpression) ||
                !(rightExpression instanceof FieldReferenceExpression)
              ) {
                throw javaError("ClassCastException");
              }
              if (
                previousExpression.getName() === rightExpression.getName() &&
                ByteCodeParser.typesEqual(
                  previousExpression.getExpression().getType(),
                  rightExpression.getExpression().getType(),
                )
              ) {
                rightExpression = this.newPreArithmeticOperatorExpression(
                  lastExpression.getLineNumber(),
                  lastExpression.getOperator(),
                  previousExpression,
                );
                resolvedStatements.removeLast();
              }
            }
          }
        } else if (lastExpression.isPostOperatorExpression()) {
          if (!(lastExpression instanceof PostOperatorExpression)) {
            throw javaError("ClassCastException");
          }
          if (lastExpression.getExpression() === rightExpression) {
            rightExpression = lastExpression;
            resolvedStatements.removeLast();
          }
        }
      }
    }

    resolvedStatements.add(
      new ExpressionStatement(
        new BinaryOperatorExpression(
          lineNumber,
          leftExpression.getType(),
          leftExpression,
          "=",
          rightExpression,
          16,
        ),
      ),
    );
  }

  private static sameRuntimeClass(left: Expression, right: Expression): boolean {
    return Object.getPrototypeOf(left) === Object.getPrototypeOf(right);
  }

  private static typesEqual(left: Type, right: Type): boolean {
    return (left as Type & { equals(other: Type): boolean }).equals(right);
  }

  private static getLastRightExpression(expression: Expression): Expression {
    let current = requireReference(expression);
    while (true) {
      if (requireReference(current.getOperator()) !== "=") return current;
      const right = requireReference(current.getRightExpression());
      if (!right.isBinaryOperatorExpression()) return right;
      current = right;
    }
  }

  private newPreArithmeticOperatorExpression(
    lineNumber: number,
    operator: string,
    expression: Expression,
  ): Expression {
    this.reduceIntegerLocalVariableType(expression);
    return new PreOperatorExpression(lineNumber, operator, expression);
  }

  private newPostArithmeticOperatorExpression(
    lineNumber: number,
    expression: Expression,
    operator: string,
  ): Expression {
    this.reduceIntegerLocalVariableType(expression);
    return new PostOperatorExpression(lineNumber, expression, operator);
  }

  private reduceIntegerLocalVariableType(expression: Expression): void {
    if (!expression.isLocalVariableReferenceExpression()) return;
    if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
      throw javaError("ClassCastException");
    }
    const localVariable = requireReference(expression.getLocalVariable());
    if (
      localVariable.isPrimitiveLocalVariable() &&
      localVariable.isAssignableFrom(
        this.typeBounds as Map<string, BaseType>,
        PrimitiveType.MAYBE_BOOLEAN_TYPE,
      )
    ) {
      localVariable.typeOnRight(
        this.typeBounds as Map<string, BaseType>,
        PrimitiveType.MAYBE_BYTE_TYPE,
      );
    }
  }

  private parseIINC(
    statements: Statements,
    stack: DefaultStack<Expression>,
    lineNumber: number,
    offset: number,
    localVariable: AbstractLocalVariable,
    count: number,
  ): void {
    const resolvedStack = requireReference(stack);
    let expression: Expression;

    if (!resolvedStack.isEmpty()) {
      expression = resolvedStack.peek();
      if (
        requireReference(expression).getLineNumber() === lineNumber &&
        expression.isLocalVariableReferenceExpression()
      ) {
        if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
          throw javaError("ClassCastException");
        }
        if (expression.getLocalVariable() === localVariable) {
          resolvedStack.pop();
          if (count === 1) {
            resolvedStack.push(
              this.newPostArithmeticOperatorExpression(
                lineNumber, expression, "++",
              ),
            );
          } else if (count === -1) {
            resolvedStack.push(
              this.newPostArithmeticOperatorExpression(
                lineNumber, expression, "--",
              ),
            );
          }
          return;
        }
      }
    }

    expression = new ClassFileLocalVariableReferenceExpression(
      lineNumber, offset, localVariable,
    );
    if (count === 1) {
      expression = this.newPreArithmeticOperatorExpression(
        lineNumber, "++", expression,
      );
    } else if (count === -1) {
      expression = this.newPreArithmeticOperatorExpression(
        lineNumber, "--", expression,
      );
    } else if (count >= 0) {
      expression = new BinaryOperatorExpression(
        lineNumber, expression.getType(), expression, "+=",
        new IntegerConstantExpression(
          lineNumber, expression.getType(), count,
        ),
        16,
      );
    } else {
      expression = new BinaryOperatorExpression(
        lineNumber, expression.getType(), expression, "-=",
        new IntegerConstantExpression(
          lineNumber, expression.getType(), -count,
        ),
        16,
      );
    }
    requireReference(statements).add(new ExpressionStatement(expression));
  }

  private parseIF(
    stack: DefaultStack<Expression>,
    lineNumber: number,
    basicBlock: BasicBlock,
    operator1: string,
    operator2: string,
    priority: number,
  ): void {
    const resolvedStack = requireReference(stack);
    const expression = requireReference(resolvedStack.pop());
    const inverse = requireReference(basicBlock).mustInverseCondition();

    if (Object.getPrototypeOf(expression) === ClassFileCmpExpression.prototype) {
      if (!(expression instanceof ClassFileCmpExpression)) {
        throw javaError("ClassCastException");
      }
      const left = expression.getLeftExpression();
      const right = expression.getRightExpression();
      this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
        requireReference(left).getType(), left,
      );
      this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
        requireReference(right).getType(), right,
      );
      resolvedStack.push(
        new BinaryOperatorExpression(
          lineNumber, PrimitiveType.TYPE_BOOLEAN, left,
          inverse ? operator1 : operator2, right, priority,
        ),
      );
      return;
    }

    const type = expression.getType();
    if (requireReference(type).isPrimitiveType()) {
      if (!(type instanceof PrimitiveType)) {
        throw javaError("ClassCastException");
      }
      this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
        type, expression,
      );
      switch (type.getJavaPrimitiveFlags()) {
        case PrimitiveType.FLAG_BOOLEAN:
          if (inverse !== (operator1 === "==")) {
            resolvedStack.push(expression);
          } else {
            resolvedStack.push(new PreOperatorExpression(lineNumber, "!", expression));
          }
          break;
        case PrimitiveType.FLAG_FLOAT:
          resolvedStack.push(new BinaryOperatorExpression(
            lineNumber, PrimitiveType.TYPE_BOOLEAN, expression,
            inverse ? operator1 : operator2,
            new FloatConstantExpression(lineNumber, 0), 9,
          ));
          break;
        case PrimitiveType.FLAG_DOUBLE:
          resolvedStack.push(new BinaryOperatorExpression(
            lineNumber, PrimitiveType.TYPE_BOOLEAN, expression,
            inverse ? operator1 : operator2,
            new DoubleConstantExpression(lineNumber, 0), 9,
          ));
          break;
        case PrimitiveType.FLAG_LONG:
          resolvedStack.push(new BinaryOperatorExpression(
            lineNumber, PrimitiveType.TYPE_BOOLEAN, expression,
            inverse ? operator1 : operator2,
            new LongConstantExpression(lineNumber, 0n), 9,
          ));
          break;
        default:
          resolvedStack.push(new BinaryOperatorExpression(
            lineNumber, PrimitiveType.TYPE_BOOLEAN, expression,
            inverse ? operator1 : operator2,
            new IntegerConstantExpression(lineNumber, type, 0), 9,
          ));
          break;
      }
      return;
    }

    resolvedStack.push(new BinaryOperatorExpression(
      lineNumber, PrimitiveType.TYPE_BOOLEAN, expression,
      inverse ? operator1 : operator2,
      new NullExpression(lineNumber, type), 9,
    ));
  }

  private parseXRETURN(
    statements: Statements,
    stack: DefaultStack<Expression>,
    sourceLineNumber: number,
  ): void {
    const resolvedStack = requireReference(stack);
    let lineNumber = sourceLineNumber;
    let valueReference = resolvedStack.pop();

    if (requireReference(valueReference).isNewArray()) {
      valueReference = NewArrayMaker.make(statements, valueReference);
    }

    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      this.returnedType as Type, valueReference,
    );

    if (lineNumber > requireReference(valueReference).getLineNumber()) {
      lineNumber = valueReference.getLineNumber();
    }

    const resolvedStatements = requireReference(statements);
    if (!resolvedStatements.isEmpty() && valueReference.isLocalVariableReferenceExpression()) {
      const lastStatement = resolvedStatements.getLast();
      if (requireReference(lastStatement).isExpressionStatement()) {
        const expression = requireReference(
          requireReference(resolvedStatements.getLast()).getExpression(),
        );
        if (
          lineNumber <= expression.getLineNumber() &&
          expression.isBinaryOperatorExpression() &&
          requireReference(expression.getOperator()) === "=" &&
          requireReference(expression.getLeftExpression())
            .isLocalVariableReferenceExpression()
        ) {
          const left = expression.getLeftExpression();
          if (!(left instanceof ClassFileLocalVariableReferenceExpression) ||
              !(valueReference instanceof ClassFileLocalVariableReferenceExpression)) {
            throw javaError("ClassCastException");
          }
          if (left.getLocalVariable() === valueReference.getLocalVariable()) {
            requireReference(this.localVariableMaker).removeLocalVariable(
              left.getLocalVariable(),
            );
            resolvedStatements.removeLast();
            resolvedStatements.add(new ReturnExpressionStatement(
              lineNumber, expression.getRightExpression(),
            ));
            return;
          }
        }
      }
    }

    resolvedStatements.add(
      new ReturnExpressionStatement(lineNumber, valueReference),
    );
  }

  private newIntegerBinaryOperatorExpression(
    lineNumber: number,
    leftExpression: Expression,
    operator: string,
    rightExpression: Expression,
    priority: number,
  ): Expression {
    if (leftExpression.isLocalVariableReferenceExpression()) {
      if (!(leftExpression instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }
      leftExpression.getLocalVariable().typeOnLeft(
        this.typeBounds as Map<string, BaseType>,
        PrimitiveType.MAYBE_BYTE_TYPE,
      );
    }
    if (rightExpression.isLocalVariableReferenceExpression()) {
      if (!(rightExpression instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }
      rightExpression.getLocalVariable().typeOnLeft(
        this.typeBounds as Map<string, BaseType>,
        PrimitiveType.MAYBE_BYTE_TYPE,
      );
    }
    return new BinaryOperatorExpression(
      lineNumber, PrimitiveType.TYPE_INT, leftExpression, operator,
      rightExpression, priority,
    );
  }

  private newIntegerOrBooleanBinaryOperatorExpression(
    lineNumber: number,
    leftExpression: Expression,
    operator: string,
    rightExpression: Expression,
    priority: number,
  ): Expression {
    let type: Type = PrimitiveType.TYPE_INT;
    const typeBounds = this.typeBounds as Map<string, BaseType>;

    if (leftExpression.isLocalVariableReferenceExpression()) {
      if (!(leftExpression instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }
      const leftVariable = leftExpression.getLocalVariable();
      if (rightExpression.isLocalVariableReferenceExpression()) {
        if (!(rightExpression instanceof ClassFileLocalVariableReferenceExpression)) {
          throw javaError("ClassCastException");
        }
        const rightVariable = rightExpression.getLocalVariable();
        if (
          leftVariable.isAssignableFrom(typeBounds, PrimitiveType.TYPE_BOOLEAN) ||
          rightVariable.isAssignableFrom(typeBounds, PrimitiveType.TYPE_BOOLEAN)
        ) {
          leftVariable.variableOnRight(typeBounds, rightVariable);
          rightVariable.variableOnLeft(typeBounds, leftVariable);
          if (
            leftVariable.getType() === PrimitiveType.TYPE_BOOLEAN ||
            rightVariable.getType() === PrimitiveType.TYPE_BOOLEAN
          ) {
            type = PrimitiveType.TYPE_BOOLEAN;
          }
        }
      } else if (rightExpression.getType() === PrimitiveType.TYPE_BOOLEAN) {
        leftVariable.typeOnRight(typeBounds, PrimitiveType.TYPE_BOOLEAN);
        type = PrimitiveType.TYPE_BOOLEAN;
      }
    } else if (rightExpression.isLocalVariableReferenceExpression()) {
      if (leftExpression.getType() === PrimitiveType.TYPE_BOOLEAN) {
        if (!(rightExpression instanceof ClassFileLocalVariableReferenceExpression)) {
          throw javaError("ClassCastException");
        }
        rightExpression.getLocalVariable().typeOnRight(
          typeBounds, PrimitiveType.TYPE_BOOLEAN,
        );
        type = PrimitiveType.TYPE_BOOLEAN;
      }
    }

    if (type === PrimitiveType.TYPE_INT) {
      const leftType = requireReference(leftExpression.getType());
      const rightType = requireReference(rightExpression.getType());
      if (leftType.isPrimitiveType() && rightType.isPrimitiveType()) {
        if (!(leftType instanceof PrimitiveType) || !(rightType instanceof PrimitiveType)) {
          throw javaError("ClassCastException");
        }
        const leftFlags = leftType.getFlags();
        const rightFlags = rightType.getFlags();
        const leftBoolean = (leftFlags & PrimitiveType.FLAG_BOOLEAN) !== 0;
        const rightBoolean = (rightFlags & PrimitiveType.FLAG_BOOLEAN) !== 0;
        let commonFlags = (leftFlags | rightFlags) | 0;
        if (!leftBoolean || !rightBoolean) {
          commonFlags &= ~PrimitiveType.FLAG_BOOLEAN;
        }
        type = PrimitiveTypeUtil.getPrimitiveTypeFromFlags(commonFlags) ??
          PrimitiveType.TYPE_INT;
      }
    }

    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      leftExpression.getType(), rightExpression,
    );
    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      rightExpression.getType(), leftExpression,
    );
    return new BinaryOperatorExpression(
      lineNumber, type, leftExpression, operator, rightExpression, priority,
    );
  }

  private newIntegerOrBooleanComparisonOperatorExpression(
    lineNumber: number,
    leftExpression: Expression,
    operator: string,
    rightExpression: Expression,
    priority: number,
  ): Expression {
    const typeBounds = this.typeBounds as Map<string, BaseType>;
    if (leftExpression.isLocalVariableReferenceExpression()) {
      if (!(leftExpression instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }
      const leftVariable = leftExpression.getLocalVariable();
      if (rightExpression.isLocalVariableReferenceExpression()) {
        if (!(rightExpression instanceof ClassFileLocalVariableReferenceExpression)) {
          throw javaError("ClassCastException");
        }
        const rightVariable = rightExpression.getLocalVariable();
        if (
          leftVariable.isAssignableFrom(typeBounds, PrimitiveType.TYPE_BOOLEAN) ||
          rightVariable.isAssignableFrom(typeBounds, PrimitiveType.TYPE_BOOLEAN)
        ) {
          leftVariable.variableOnRight(typeBounds, rightVariable);
          rightVariable.variableOnLeft(typeBounds, leftVariable);
        }
      } else if (rightExpression.getType() === PrimitiveType.TYPE_BOOLEAN) {
        leftVariable.typeOnRight(typeBounds, PrimitiveType.TYPE_BOOLEAN);
      }
    } else if (rightExpression.isLocalVariableReferenceExpression() &&
               leftExpression.getType() === PrimitiveType.TYPE_BOOLEAN) {
      if (!(rightExpression instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }
      rightExpression.getLocalVariable().typeOnRight(
        typeBounds, PrimitiveType.TYPE_BOOLEAN,
      );
    }
    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      leftExpression.getType(), rightExpression,
    );
    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      rightExpression.getType(), leftExpression,
    );
    return new BinaryOperatorExpression(
      lineNumber, PrimitiveType.TYPE_BOOLEAN, leftExpression, operator,
      rightExpression, priority,
    );
  }

  private newIntegerComparisonOperatorExpression(
    lineNumber: number,
    leftExpression: Expression,
    operator: string,
    rightExpression: Expression,
    priority: number,
  ): Expression {
    const typeBounds = this.typeBounds as Map<string, BaseType>;
    if (leftExpression.isLocalVariableReferenceExpression()) {
      if (!(leftExpression instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }
      leftExpression.getLocalVariable().typeOnLeft(
        typeBounds, PrimitiveType.MAYBE_BYTE_TYPE,
      );
    }
    if (rightExpression.isLocalVariableReferenceExpression()) {
      if (!(rightExpression instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }
      rightExpression.getLocalVariable().typeOnLeft(
        typeBounds, PrimitiveType.MAYBE_BYTE_TYPE,
      );
    }
    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      leftExpression.getType(), rightExpression,
    );
    this.typeParametersToTypeArgumentsBinder.bindParameterTypesWithArgumentTypes(
      rightExpression.getType(), leftExpression,
    );
    return new BinaryOperatorExpression(
      lineNumber, PrimitiveType.TYPE_BOOLEAN, leftExpression, operator,
      rightExpression, priority,
    );
  }

  protected static forceExplicitCastExpression(expression: Expression): Expression {
    let current = expression;
    while (current.isCastExpression()) {
      if (!(current instanceof CastExpression)) {
        throw javaError("ClassCastException");
      }
      current.setExplicit(true);
      current = current.getExpression();
    }
    return expression;
  }

  private parseLDC(
    stack: DefaultStack<Expression>,
    constants: ConstantPool,
    lineNumber: number,
    constant: Constant | null,
  ): void {
    const resolvedConstant = requireReference(constant);

    switch (resolvedConstant.getTag()) {
      case Constant.CONSTANT_Integer: {
        const value = castConstant(resolvedConstant, ConstantInteger).getValue();
        pushExpression(
          stack,
          new IntegerConstantExpression(
            lineNumber,
            PrimitiveTypeUtil.getPrimitiveTypeFromValue(value),
            value,
          ),
        );
        break;
      }
      case Constant.CONSTANT_Float: {
        const value = castConstant(resolvedConstant, ConstantFloat).getValue();
        if (Object.is(value, FLOAT_MIN_VALUE)) {
          pushExpression(
            stack,
            this.newNamedField(
              lineNumber,
              PrimitiveType.TYPE_FLOAT,
              ObjectType.TYPE_FLOAT,
              "java/lang/Float",
              "MIN_VALUE",
              "F",
            ),
          );
        } else if (Object.is(value, FLOAT_MAX_VALUE)) {
          pushExpression(
            stack,
            this.newNamedField(
              lineNumber,
              PrimitiveType.TYPE_FLOAT,
              ObjectType.TYPE_FLOAT,
              "java/lang/Float",
              "MAX_VALUE",
              "F",
            ),
          );
        } else if (value === Number.NEGATIVE_INFINITY) {
          pushExpression(
            stack,
            this.newNamedField(
              lineNumber,
              PrimitiveType.TYPE_FLOAT,
              ObjectType.TYPE_FLOAT,
              "java/lang/Float",
              "NEGATIVE_INFINITY",
              "F",
            ),
          );
        } else if (value === Number.POSITIVE_INFINITY) {
          pushExpression(
            stack,
            this.newNamedField(
              lineNumber,
              PrimitiveType.TYPE_FLOAT,
              ObjectType.TYPE_FLOAT,
              "java/lang/Float",
              "POSITIVE_INFINITY",
              "F",
            ),
          );
        } else if (Number.isNaN(value)) {
          pushExpression(
            stack,
            this.newNamedField(
              lineNumber,
              PrimitiveType.TYPE_FLOAT,
              ObjectType.TYPE_FLOAT,
              "java/lang/Float",
              "NaN",
              "F",
            ),
          );
        } else {
          pushExpression(stack, new FloatConstantExpression(lineNumber, value));
        }
        break;
      }
      case Constant.CONSTANT_Class: {
        const typeNameIndex = castConstant(
          resolvedConstant,
          ConstantClass,
        ).getNameIndex();
        const typeNameConstant = castConstant(
          constants.getConstant(typeNameIndex),
          ConstantUtf8,
        );
        const typeName = typeNameConstant.getValue();
        let type: Type | null;
        try {
          type = requireReference(this.typeMaker).makeFromDescriptorOrInternalTypeName(
            typeName as string,
          );
        } catch (error: unknown) {
          if (typeName === null && error instanceof TypeError) {
            throw javaError("NullPointerException");
          }
          throw error;
        }
        if (type === null) {
          type = PrimitiveTypeUtil.getPrimitiveTypeFromDescriptor(
            requireReference(typeName),
          );
        }
        pushExpression(
          stack,
          new TypeReferenceDotClassExpression(lineNumber, type as Type),
        );
        break;
      }
      case Constant.CONSTANT_Long: {
        const value = castConstant(resolvedConstant, ConstantLong).getValue();
        if (value === LONG_MIN_VALUE) {
          pushExpression(
            stack,
            this.newNamedField(
              lineNumber,
              PrimitiveType.TYPE_LONG,
              ObjectType.TYPE_LONG,
              "java/lang/Long",
              "MIN_VALUE",
              "J",
            ),
          );
        } else if (value === LONG_MAX_VALUE) {
          pushExpression(
            stack,
            this.newNamedField(
              lineNumber,
              PrimitiveType.TYPE_LONG,
              ObjectType.TYPE_LONG,
              "java/lang/Long",
              "MAX_VALUE",
              "J",
            ),
          );
        } else {
          pushExpression(stack, new LongConstantExpression(lineNumber, value));
        }
        break;
      }
      case Constant.CONSTANT_Double: {
        const value = castConstant(resolvedConstant, ConstantDouble).getValue();
        let owner = ObjectType.TYPE_DOUBLE;
        let ownerName = "java/lang/Double";
        let name: string | null = null;
        if (Object.is(value, Number.MIN_VALUE)) name = "MIN_VALUE";
        else if (Object.is(value, Number.MAX_VALUE)) name = "MAX_VALUE";
        else if (value === Number.NEGATIVE_INFINITY) name = "NEGATIVE_INFINITY";
        else if (value === Number.POSITIVE_INFINITY) name = "POSITIVE_INFINITY";
        else if (Number.isNaN(value)) name = "NaN";
        else if (Object.is(value, Math.E)) {
          owner = ObjectType.TYPE_MATH;
          ownerName = "java/lang/Math";
          name = "E";
        } else if (Object.is(value, Math.PI)) {
          owner = ObjectType.TYPE_MATH;
          ownerName = "java/lang/Math";
          name = "PI";
        }

        if (name === null) {
          pushExpression(stack, new DoubleConstantExpression(lineNumber, value));
        } else {
          pushExpression(
            stack,
            this.newNamedField(
              lineNumber,
              PrimitiveType.TYPE_DOUBLE,
              owner,
              ownerName,
              name,
              "D",
            ),
          );
        }
        break;
      }
      case Constant.CONSTANT_String: {
        const stringIndex = castConstant(
          resolvedConstant,
          ConstantString,
        ).getStringIndex();
        pushExpression(
          stack,
          new StringConstantExpression(
            lineNumber,
            constants.getConstantUtf8(stringIndex) as string,
          ),
        );
        break;
      }
    }
  }

  private newNamedField(
    lineNumber: number,
    type: Type,
    owner: ObjectType,
    internalTypeName: string,
    name: string,
    descriptor: string,
  ): FieldReferenceExpression {
    return new FieldReferenceExpression(
      lineNumber,
      type,
      new ObjectTypeReferenceExpression(lineNumber, owner),
      internalTypeName,
      name,
      descriptor,
    );
  }
}
