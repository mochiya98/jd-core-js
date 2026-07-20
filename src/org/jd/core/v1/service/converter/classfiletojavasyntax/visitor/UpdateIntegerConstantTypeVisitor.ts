/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { ArrayVariableInitializer } from "../../../../model/javasyntax/declaration/ArrayVariableInitializer.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ExpressionVariableInitializer } from "../../../../model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { LocalVariableDeclaration } from "../../../../model/javasyntax/declaration/LocalVariableDeclaration.ts";
import type { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import { BooleanExpression } from "../../../../model/javasyntax/expression/BooleanExpression.ts";
import { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import type { ConstructorInvocationExpression } from "../../../../model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import type { EnumConstantReferenceExpression } from "../../../../model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import type { LambdaIdentifiersExpression } from "../../../../model/javasyntax/expression/LambdaIdentifiersExpression.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import type { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import type { NewArray } from "../../../../model/javasyntax/expression/NewArray.ts";
import type { NewExpression } from "../../../../model/javasyntax/expression/NewExpression.ts";
import type { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import type { SuperConstructorInvocationExpression } from "../../../../model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import type { SuperExpression } from "../../../../model/javasyntax/expression/SuperExpression.ts";
import { TernaryOperatorExpression } from "../../../../model/javasyntax/expression/TernaryOperatorExpression.ts";
import type { ThisExpression } from "../../../../model/javasyntax/expression/ThisExpression.ts";
import type { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import type { InnerObjectReference } from "../../../../model/javasyntax/reference/InnerObjectReference.ts";
import type { ObjectReference } from "../../../../model/javasyntax/reference/ObjectReference.ts";
import type { AssertStatement } from "../../../../model/javasyntax/statement/AssertStatement.ts";
import type { BreakStatement } from "../../../../model/javasyntax/statement/BreakStatement.ts";
import type { ByteCodeStatement } from "../../../../model/javasyntax/statement/ByteCodeStatement.ts";
import type { ContinueStatement } from "../../../../model/javasyntax/statement/ContinueStatement.ts";
import type { DoWhileStatement } from "../../../../model/javasyntax/statement/DoWhileStatement.ts";
import type { ForStatement } from "../../../../model/javasyntax/statement/ForStatement.ts";
import type { IfElseStatement } from "../../../../model/javasyntax/statement/IfElseStatement.ts";
import type { IfStatement } from "../../../../model/javasyntax/statement/IfStatement.ts";
import type { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import type { TypeParameterWithTypeBounds } from "../../../../model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { Types } from "../../../../model/javasyntax/type/Types.ts";
import type { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import type { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { ClassFileConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileMethodInvocationExpression } from "../model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ClassFileNewExpression } from "../model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { PrimitiveTypeUtil } from "../util/PrimitiveTypeUtil.ts";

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

function castPrimitiveType(type: Type): PrimitiveType {
  if (!(type instanceof PrimitiveType)) {
    throw javaError("ClassCastException");
  }
  return type;
}

function castIntegerConstantExpression(
  expression: Expression,
): IntegerConstantExpression {
  if (!(expression instanceof IntegerConstantExpression)) {
    throw javaError("ClassCastException");
  }
  return expression;
}

function castTernaryOperatorExpression(
  expression: Expression,
): TernaryOperatorExpression {
  if (!(expression instanceof TernaryOperatorExpression)) {
    throw javaError("ClassCastException");
  }
  return expression;
}

class DimensionTypes extends Types {
  public override getFirst(): Type {
    return PrimitiveType.TYPE_INT;
  }
  public override getLast(): Type {
    return PrimitiveType.TYPE_INT;
  }
  public override get(_index: number): Type {
    return PrimitiveType.TYPE_INT;
  }
  public override size(): number {
    return 0;
  }
}

export class UpdateIntegerConstantTypeVisitor extends AbstractJavaSyntaxVisitor {
  protected static readonly TYPES = new Map<string, BaseType>([
    ["java/lang/String:indexOf(I)I", PrimitiveType.TYPE_CHAR],
    [
      "java/lang/String:indexOf(II)I",
      new Types(PrimitiveType.TYPE_CHAR, PrimitiveType.TYPE_INT),
    ],
    ["java/lang/String:lastIndexOf(I)I", PrimitiveType.TYPE_CHAR],
    [
      "java/lang/String:lastIndexOf(II)I",
      new Types(PrimitiveType.TYPE_CHAR, PrimitiveType.TYPE_INT),
    ],
  ]);

  protected static readonly DIMENSION_TYPES = new DimensionTypes();
  protected static readonly TYPE_CHARACTER_REFERENCE =
    new ObjectTypeReferenceExpression(ObjectType.TYPE_CHARACTER);
  protected static readonly TYPE_BYTE_REFERENCE =
    new ObjectTypeReferenceExpression(ObjectType.TYPE_BYTE);
  protected static readonly TYPE_SHORT_REFERENCE =
    new ObjectTypeReferenceExpression(ObjectType.TYPE_SHORT);
  protected static readonly TYPE_INTEGER_REFERENCE =
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER);

  protected returnedType: Type;
  protected arrayVariableInitializerType: Type | null = null;

  public constructor(returnedType: Type) {
    super();
    this.returnedType = returnedType;
  }

  public override visitAssertStatement(statement: AssertStatement): void {
    statement.setCondition(
      this.updateBooleanExpression(requireJavaReference(statement.getCondition())),
    );
  }

  public override visitDoWhileStatement(statement: DoWhileStatement): void {
    statement.setCondition(this.safeUpdateBooleanExpression(statement.getCondition()));
    this.safeAccept(statement.getStatements());
  }

  public override visitForStatement(statement: ForStatement): void {
    this.safeAccept(statement.getDeclaration());
    this.safeAccept(statement.getInit());
    statement.setCondition(this.safeUpdateBooleanExpression(statement.getCondition()));
    this.safeAccept(statement.getUpdate());
    this.safeAccept(statement.getStatements());
  }

  public override visitIfStatement(statement: IfStatement): void {
    statement.setCondition(
      this.updateBooleanExpression(requireJavaReference(statement.getCondition())),
    );
    this.safeAccept(statement.getStatements());
  }

  public override visitIfElseStatement(statement: IfElseStatement): void {
    statement.setCondition(
      this.updateBooleanExpression(requireJavaReference(statement.getCondition())),
    );
    this.safeAccept(statement.getStatements());
    requireJavaReference(statement.getElseStatements()).accept(this);
  }

  public override visitWhileStatement(statement: WhileStatement): void {
    statement.setCondition(
      this.updateBooleanExpression(requireJavaReference(statement.getCondition())),
    );
    this.safeAccept(statement.getStatements());
  }

  public override visitReturnExpressionStatement(
    statement: ReturnExpressionStatement,
  ): void {
    statement.setExpression(
      this.updateExpression(
        this.returnedType,
        requireJavaReference(statement.getExpression()),
      ),
    );
  }

  public override visitBinaryOperatorExpression(
    expression: BinaryOperatorExpression,
  ): void {
    const left = requireJavaReference(expression.getLeftExpression());
    const right = requireJavaReference(expression.getRightExpression());
    const leftType = requireJavaReference(left.getType());
    const rightType = requireJavaReference(right.getType());

    switch (expression.getOperator()) {
      case "&":
      case "|":
      case "^":
        if (leftType.isPrimitiveType() && rightType.isPrimitiveType()) {
          let type: Type | null = PrimitiveTypeUtil.getCommonPrimitiveType(
            castPrimitiveType(leftType),
            castPrimitiveType(rightType),
          );
          if (type === null) {
            type = PrimitiveType.TYPE_INT;
          }
          expression.setLeftExpression(this.updateExpression(type, left));
          expression.setRightExpression(this.updateExpression(type, right));
        }
        break;
      case "=":
        left.accept(this);
        expression.setRightExpression(this.updateExpression(leftType, right));
        break;
      case ">":
      case ">=":
      case "<":
      case "<=":
      case "==":
      case "!=":
        if (leftType.getDimension() === 0 && rightType.getDimension() === 0) {
          if (leftType.isPrimitiveType()) {
            if (rightType.isPrimitiveType()) {
              let type: Type | null;
              if (leftType === rightType) {
                type = leftType;
              } else {
                type = PrimitiveTypeUtil.getCommonPrimitiveType(
                  castPrimitiveType(leftType),
                  castPrimitiveType(rightType),
                );
                if (type === null) {
                  type = PrimitiveType.TYPE_INT;
                }
              }
              expression.setLeftExpression(this.updateExpression(type, left));
              expression.setRightExpression(this.updateExpression(type, right));
            } else {
              expression.setLeftExpression(this.updateExpression(rightType, left));
              right.accept(this);
            }
            break;
          } else if (rightType.isPrimitiveType()) {
            left.accept(this);
            expression.setRightExpression(this.updateExpression(leftType, right));
            break;
          }
        }

        left.accept(this);
        right.accept(this);
        break;
      default:
        expression.setRightExpression(
          this.updateExpression(requireJavaReference(expression.getType()), right),
        );
        expression.setLeftExpression(
          this.updateExpression(requireJavaReference(expression.getType()), left),
        );
        break;
    }
  }

  public override visitLambdaIdentifiersExpression(
    expression: LambdaIdentifiersExpression,
  ): void {
    const returnedType = this.returnedType;
    this.returnedType = requireJavaReference(expression.getReturnedType());
    this.safeAccept(expression.getStatements());
    this.returnedType = returnedType;
  }

  public override visitSuperConstructorInvocationExpression(
    expression: SuperConstructorInvocationExpression,
  ): void {
    const parameters = expression.getParameters();
    if (parameters !== null && parameters !== undefined) {
      if (!(expression instanceof ClassFileSuperConstructorInvocationExpression)) {
        throw javaError("ClassCastException");
      }
      expression.setParameters(
        this.updateExpressions(
          requireJavaReference(expression.getParameterTypes()),
          parameters,
        ),
      );
    }
  }

  public override visitConstructorInvocationExpression(
    expression: ConstructorInvocationExpression,
  ): void {
    const parameters = expression.getParameters();
    if (parameters !== null && parameters !== undefined) {
      if (!(expression instanceof ClassFileConstructorInvocationExpression)) {
        throw javaError("ClassCastException");
      }
      expression.setParameters(
        this.updateExpressions(
          requireJavaReference(expression.getParameterTypes()),
          parameters,
        ),
      );
    }
  }

  public override visitMethodInvocationExpression(
    expression: MethodInvocationExpression,
  ): void {
    const parameters = expression.getParameters();

    if (parameters !== null && parameters !== undefined) {
      let types = UpdateIntegerConstantTypeVisitor.TYPES.get(
        `${expression.getInternalTypeName()}:${expression.getName()}${expression.getDescriptor()}`,
      );

      if (types === undefined) {
        if (!(expression instanceof ClassFileMethodInvocationExpression)) {
          throw javaError("ClassCastException");
        }
        types = requireJavaReference(expression.getParameterTypes());
      }

      expression.setParameters(this.updateExpressions(types, parameters));
    }

    requireJavaReference(expression.getExpression()).accept(this);
  }

  public override visitNewExpression(expression: NewExpression): void {
    const parameters = expression.getParameters();

    if (parameters !== null && parameters !== undefined) {
      let types = UpdateIntegerConstantTypeVisitor.TYPES.get(
        `${requireJavaReference(expression.getObjectType()).getInternalName()}:<init>${expression.getDescriptor()}`,
      );

      if (types === undefined) {
        if (!(expression instanceof ClassFileNewExpression)) {
          throw javaError("ClassCastException");
        }
        types = requireJavaReference(expression.getParameterTypes());
      }

      expression.setParameters(this.updateExpressions(types, parameters));
    }
  }

  public override visitNewArray(expression: NewArray): void {
    const dimensions = expression.getDimensionExpressionList();
    if (dimensions !== null && dimensions !== undefined) {
      this.updateExpressions(
        UpdateIntegerConstantTypeVisitor.DIMENSION_TYPES,
        dimensions,
      );
    }
  }

  public override visitArrayExpression(expression: ArrayExpression): void {
    requireJavaReference(expression.getExpression()).accept(this);
    expression.setIndex(
      this.updateExpression(
        PrimitiveType.TYPE_INT,
        requireJavaReference(expression.getIndex()),
      ),
    );
  }

  public override visitCastExpression(expression: CastExpression): void {
    expression.setExpression(
      this.updateExpression(
        requireJavaReference(expression.getType()),
        requireJavaReference(expression.getExpression()),
      ),
    );
  }

  public override visitTernaryOperatorExpression(
    expression: TernaryOperatorExpression,
  ): void {
    const trueExpression = requireJavaReference(expression.getTrueExpression());
    const falseExpression = requireJavaReference(expression.getFalseExpression());
    const trueType = requireJavaReference(trueExpression.getType());
    const falseType = requireJavaReference(falseExpression.getType());

    expression.setCondition(
      this.updateBooleanExpression(requireJavaReference(expression.getCondition())),
    );

    if (trueType.isPrimitiveType()) {
      if (falseType.isPrimitiveType()) {
        expression.setTrueExpression(
          this.updateExpression(PrimitiveType.TYPE_INT, trueExpression),
        );
        expression.setFalseExpression(
          this.updateExpression(PrimitiveType.TYPE_INT, falseExpression),
        );
      } else {
        trueExpression.accept(this);
        expression.setTrueExpression(
          this.updateExpression(falseType, trueExpression),
        );
      }
    } else if (falseType.isPrimitiveType()) {
      expression.setFalseExpression(
        this.updateExpression(trueType, falseExpression),
      );
      requireJavaReference(expression.getFalseExpression()).accept(this);
    } else {
      trueExpression.accept(this);
      falseExpression.accept(this);
    }
  }

  public override visitArrayVariableInitializer(
    declaration: ArrayVariableInitializer,
  ): void {
    const type = this.arrayVariableInitializerType;
    this.arrayVariableInitializerType = requireJavaReference(declaration.getType());
    this.acceptListDeclaration(declaration);
    this.arrayVariableInitializerType = type;
  }

  public override visitLocalVariableDeclaration(
    declaration: LocalVariableDeclaration,
  ): void {
    const type = this.arrayVariableInitializerType;
    this.arrayVariableInitializerType = requireJavaReference(declaration.getType());
    requireJavaReference(declaration.getLocalVariableDeclarators()).accept(this);
    this.arrayVariableInitializerType = type;
  }

  public override visitFieldDeclaration(declaration: FieldDeclaration): void {
    const type = this.arrayVariableInitializerType;
    this.arrayVariableInitializerType = requireJavaReference(declaration.getType());
    requireJavaReference(declaration.getFieldDeclarators()).accept(this);
    this.arrayVariableInitializerType = type;
  }

  public override visitExpressionVariableInitializer(
    declaration: ExpressionVariableInitializer,
  ): void {
    if (declaration !== null && declaration !== undefined) {
      declaration.setExpression(
        this.updateExpression(
          requireJavaReference(this.arrayVariableInitializerType),
          requireJavaReference(declaration.getExpression()),
        ),
      );
    }
  }

  protected updateExpressions(
    types: BaseType,
    initialExpressions: BaseExpression,
  ): BaseExpression {
    let expressions = initialExpressions;

    if (expressions.isList()) {
      const typeList = requireJavaReference(types.getList());
      const expressionList = requireJavaReference(expressions.getList());

      for (let i = expressionList.size() - 1; i >= 0; i--) {
        const type = requireJavaReference(typeList.get(i));

        if (type.getDimension() === 0 && type.isPrimitiveType()) {
          const parameter = requireJavaReference(expressionList.get(i));
          let updatedParameter = this.updateExpression(type, parameter);

          if (updatedParameter.isIntegerConstantExpression()) {
            switch (castPrimitiveType(type).getJavaPrimitiveFlags()) {
              case PrimitiveType.FLAG_BYTE:
              case PrimitiveType.FLAG_SHORT:
                updatedParameter = new CastExpression(type, updatedParameter);
                break;
            }
          }

          expressionList.set(i, updatedParameter);
        }
      }
    } else {
      const type = requireJavaReference(types.getFirst());

      if (type.getDimension() === 0 && type.isPrimitiveType()) {
        let updatedParameter = this.updateExpression(
          type,
          expressions as Expression,
        );

        if (updatedParameter.isIntegerConstantExpression()) {
          switch (castPrimitiveType(type).getJavaPrimitiveFlags()) {
            case PrimitiveType.FLAG_BYTE:
            case PrimitiveType.FLAG_SHORT:
              updatedParameter = new CastExpression(type, updatedParameter);
              break;
          }
        }

        expressions = updatedParameter;
      }
    }

    expressions.accept(this);
    return expressions;
  }

  protected updateExpression(type: Type, expression: Expression): Expression {
    if (
      type !== requireJavaReference(expression.getType()) &&
      expression.isIntegerConstantExpression()
    ) {
      let targetType = type;
      if (ObjectType.TYPE_STRING.equals(targetType)) {
        targetType = PrimitiveType.TYPE_CHAR;
      }

      if (requireJavaReference(targetType).isPrimitiveType()) {
        const primitiveType = castPrimitiveType(targetType);
        const integerConstantExpression = castIntegerConstantExpression(expression);
        const integerPrimitiveType = castPrimitiveType(
          requireJavaReference(integerConstantExpression.getType()),
        );
        const value = integerConstantExpression.getIntegerValue();
        const lineNumber = integerConstantExpression.getLineNumber();

        switch (primitiveType.getJavaPrimitiveFlags()) {
          case PrimitiveType.FLAG_BOOLEAN:
            return new BooleanExpression(lineNumber, value !== 0);
          case PrimitiveType.FLAG_CHAR:
            switch (value) {
              case 0:
                return new FieldReferenceExpression(
                  lineNumber,
                  PrimitiveType.TYPE_CHAR,
                  UpdateIntegerConstantTypeVisitor.TYPE_CHARACTER_REFERENCE,
                  "java/lang/Character",
                  "MIN_VALUE",
                  "C",
                );
              case 65_535:
                return new FieldReferenceExpression(
                  lineNumber,
                  PrimitiveType.TYPE_CHAR,
                  UpdateIntegerConstantTypeVisitor.TYPE_CHARACTER_REFERENCE,
                  "java/lang/Character",
                  "MAX_VALUE",
                  "C",
                );
              default:
                if (
                  (integerPrimitiveType.getFlags() & primitiveType.getFlags()) !== 0
                ) {
                  integerConstantExpression.setType(targetType);
                } else {
                  integerConstantExpression.setType(PrimitiveType.TYPE_INT);
                }
                break;
            }
            break;
          case PrimitiveType.FLAG_BYTE:
            switch (value) {
              case -128:
                return new FieldReferenceExpression(
                  lineNumber,
                  PrimitiveType.TYPE_BYTE,
                  UpdateIntegerConstantTypeVisitor.TYPE_BYTE_REFERENCE,
                  "java/lang/Byte",
                  "MIN_VALUE",
                  "B",
                );
              case 127:
                return new FieldReferenceExpression(
                  lineNumber,
                  PrimitiveType.TYPE_BYTE,
                  UpdateIntegerConstantTypeVisitor.TYPE_BYTE_REFERENCE,
                  "java/lang/Byte",
                  "MAX_VALUE",
                  "B",
                );
              default:
                if (
                  (integerPrimitiveType.getFlags() & primitiveType.getFlags()) !== 0
                ) {
                  integerConstantExpression.setType(targetType);
                } else {
                  integerConstantExpression.setType(PrimitiveType.TYPE_INT);
                }
                break;
            }
            break;
          case PrimitiveType.FLAG_SHORT:
            switch (value) {
              case -32_768:
                return new FieldReferenceExpression(
                  lineNumber,
                  PrimitiveType.TYPE_SHORT,
                  UpdateIntegerConstantTypeVisitor.TYPE_SHORT_REFERENCE,
                  "java/lang/Short",
                  "MIN_VALUE",
                  "S",
                );
              case 32_767:
                return new FieldReferenceExpression(
                  lineNumber,
                  PrimitiveType.TYPE_SHORT,
                  UpdateIntegerConstantTypeVisitor.TYPE_SHORT_REFERENCE,
                  "java/lang/Short",
                  "MAX_VALUE",
                  "S",
                );
              default:
                if (
                  (integerPrimitiveType.getFlags() & primitiveType.getFlags()) !== 0
                ) {
                  integerConstantExpression.setType(targetType);
                } else {
                  integerConstantExpression.setType(PrimitiveType.TYPE_INT);
                }
                break;
            }
            break;
          case PrimitiveType.FLAG_INT:
            switch (value) {
              case -2_147_483_648:
                return new FieldReferenceExpression(
                  lineNumber,
                  PrimitiveType.TYPE_INT,
                  UpdateIntegerConstantTypeVisitor.TYPE_INTEGER_REFERENCE,
                  "java/lang/Integer",
                  "MIN_VALUE",
                  "I",
                );
              case 2_147_483_647:
                return new FieldReferenceExpression(
                  lineNumber,
                  PrimitiveType.TYPE_INT,
                  UpdateIntegerConstantTypeVisitor.TYPE_INTEGER_REFERENCE,
                  "java/lang/Integer",
                  "MAX_VALUE",
                  "I",
                );
              default:
                if (
                  (integerPrimitiveType.getFlags() & primitiveType.getFlags()) !== 0
                ) {
                  integerConstantExpression.setType(targetType);
                } else {
                  integerConstantExpression.setType(PrimitiveType.TYPE_INT);
                }
                break;
            }
            break;
          case PrimitiveType.FLAG_LONG:
            return new LongConstantExpression(
              integerConstantExpression.getLineNumber(),
              BigInt(integerConstantExpression.getIntegerValue()),
            );
        }

        return expression;
      }
    }

    if (
      requireJavaReference(type).isPrimitiveType() &&
      expression.isTernaryOperatorExpression()
    ) {
      const ternary = castTernaryOperatorExpression(expression);
      ternary.setType(type);
      ternary.setCondition(
        this.updateBooleanExpression(requireJavaReference(ternary.getCondition())),
      );
      ternary.setTrueExpression(
        this.updateExpression(type, requireJavaReference(ternary.getTrueExpression())),
      );
      ternary.setFalseExpression(
        this.updateExpression(type, requireJavaReference(ternary.getFalseExpression())),
      );
      return expression;
    }

    expression.accept(this);
    return expression;
  }

  protected safeUpdateBooleanExpression(
    expression: Expression | null | undefined,
  ): Expression | null {
    return expression == null ? null : this.updateBooleanExpression(expression);
  }

  protected updateBooleanExpression(expression: Expression): Expression {
    if (PrimitiveType.TYPE_BOOLEAN !== requireJavaReference(expression.getType())) {
      if (expression.isIntegerConstantExpression()) {
        return new BooleanExpression(
          expression.getLineNumber(),
          expression.getIntegerValue() !== 0,
        );
      } else if (expression.isTernaryOperatorExpression()) {
        const ternary = castTernaryOperatorExpression(expression);
        ternary.setType(PrimitiveType.TYPE_BOOLEAN);
        ternary.setCondition(
          this.updateBooleanExpression(requireJavaReference(ternary.getCondition())),
        );
        ternary.setTrueExpression(
          this.updateBooleanExpression(requireJavaReference(ternary.getTrueExpression())),
        );
        ternary.setFalseExpression(
          this.updateBooleanExpression(requireJavaReference(ternary.getFalseExpression())),
        );
        return expression;
      }
    }

    expression.accept(this);
    return expression;
  }

  public override visitFloatConstantExpression(_expression: FloatConstantExpression): void {}
  public override visitIntegerConstantExpression(_expression: IntegerConstantExpression): void {}
  public override visitConstructorReferenceExpression(_expression: ConstructorReferenceExpression): void {}
  public override visitDoubleConstantExpression(_expression: DoubleConstantExpression): void {}
  public override visitEnumConstantReferenceExpression(_expression: EnumConstantReferenceExpression): void {}
  public override visitLocalVariableReferenceExpression(_expression: LocalVariableReferenceExpression): void {}
  public override visitLongConstantExpression(_expression: LongConstantExpression): void {}
  public override visitBreakStatement(_statement: BreakStatement): void {}
  public override visitByteCodeStatement(_statement: ByteCodeStatement): void {}
  public override visitContinueStatement(_statement: ContinueStatement): void {}
  public override visitNullExpression(_expression: NullExpression): void {}
  public override visitObjectTypeReferenceExpression(_expression: ObjectTypeReferenceExpression): void {}
  public override visitSuperExpression(_expression: SuperExpression): void {}
  public override visitThisExpression(_expression: ThisExpression): void {}
  public override visitTypeReferenceDotClassExpression(_expression: TypeReferenceDotClassExpression): void {}
  public override visitObjectReference(_reference: ObjectReference): void {}
  public override visitInnerObjectReference(_reference: InnerObjectReference): void {}
  public override visitTypeArguments(_type: TypeArguments): void {}
  public override visitWildcardExtendsTypeArgument(_type: WildcardExtendsTypeArgument): void {}
  public override visitObjectType(_type: ObjectType): void {}
  public override visitInnerObjectType(_type: InnerObjectType): void {}
  public override visitWildcardSuperTypeArgument(_type: WildcardSuperTypeArgument): void {}
  public override visitTypes(_list: Types): void {}
  public override visitTypeParameterWithTypeBounds(_type: TypeParameterWithTypeBounds): void {}
  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}
