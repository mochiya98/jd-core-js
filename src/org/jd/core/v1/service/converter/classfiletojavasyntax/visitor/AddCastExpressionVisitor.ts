/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { ArrayVariableInitializer } from "../../../../model/javasyntax/declaration/ArrayVariableInitializer.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { ExpressionVariableInitializer } from "../../../../model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import type { LocalVariableDeclaration } from "../../../../model/javasyntax/declaration/LocalVariableDeclaration.ts";
import type { LocalVariableDeclarator } from "../../../../model/javasyntax/declaration/LocalVariableDeclarator.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import type { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { ConstructorInvocationExpression } from "../../../../model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import type { EnumConstantReferenceExpression } from "../../../../model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import type { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import type { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import type { LambdaIdentifiersExpression } from "../../../../model/javasyntax/expression/LambdaIdentifiersExpression.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import type { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import type { NewExpression } from "../../../../model/javasyntax/expression/NewExpression.ts";
import { NewInitializedArray } from "../../../../model/javasyntax/expression/NewInitializedArray.ts";
import type { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import type { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import type { SuperConstructorInvocationExpression } from "../../../../model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import type { SuperExpression } from "../../../../model/javasyntax/expression/SuperExpression.ts";
import type { TernaryOperatorExpression } from "../../../../model/javasyntax/expression/TernaryOperatorExpression.ts";
import type { ThisExpression } from "../../../../model/javasyntax/expression/ThisExpression.ts";
import type { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import type { InnerObjectReference } from "../../../../model/javasyntax/reference/InnerObjectReference.ts";
import type { ObjectReference } from "../../../../model/javasyntax/reference/ObjectReference.ts";
import type { BreakStatement } from "../../../../model/javasyntax/statement/BreakStatement.ts";
import type { ByteCodeStatement } from "../../../../model/javasyntax/statement/ByteCodeStatement.ts";
import type { ContinueStatement } from "../../../../model/javasyntax/statement/ContinueStatement.ts";
import type { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { ThrowStatement } from "../../../../model/javasyntax/statement/ThrowStatement.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import type { TypeParameterWithTypeBounds } from "../../../../model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import type { Types } from "../../../../model/javasyntax/type/Types.ts";
import type { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import type { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import type { DefaultList } from "../../../../util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import { ClassFileMethodDeclaration } from "../model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileStaticInitializerDeclaration } from "../model/javasyntax/declaration/ClassFileStaticInitializerDeclaration.ts";
import { ClassFileConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileMethodInvocationExpression } from "../model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ClassFileNewExpression } from "../model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { TypeMaker } from "../util/TypeMaker.ts";
import { SearchFirstLineNumberVisitor } from "./SearchFirstLineNumberVisitor.ts";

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
  if (left === null || left === undefined) {
    throw javaError("NullPointerException");
  }

  const equals = (left as { equals?: unknown }).equals;
  return typeof equals === "function" ? Boolean(equals.call(left, right)) : left === right;
}

function castClassFileBodyDeclaration(value: BodyDeclaration): ClassFileBodyDeclaration {
  if (!(value instanceof ClassFileBodyDeclaration)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castClassFileStaticInitializerDeclaration(
  value: StaticInitializerDeclaration,
): ClassFileStaticInitializerDeclaration {
  if (!(value instanceof ClassFileStaticInitializerDeclaration)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castClassFileConstructorDeclaration(
  value: ConstructorDeclaration,
): ClassFileConstructorDeclaration {
  if (!(value instanceof ClassFileConstructorDeclaration)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castClassFileMethodDeclaration(
  value: MethodDeclaration,
): ClassFileMethodDeclaration {
  if (!(value instanceof ClassFileMethodDeclaration)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castClassFileSuperConstructorInvocationExpression(
  value: SuperConstructorInvocationExpression,
): ClassFileSuperConstructorInvocationExpression {
  if (!(value instanceof ClassFileSuperConstructorInvocationExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castClassFileConstructorInvocationExpression(
  value: ConstructorInvocationExpression,
): ClassFileConstructorInvocationExpression {
  if (!(value instanceof ClassFileConstructorInvocationExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castClassFileMethodInvocationExpression(
  value: MethodInvocationExpression | Expression,
): ClassFileMethodInvocationExpression {
  if (!(value instanceof ClassFileMethodInvocationExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castClassFileNewExpression(value: NewExpression | Expression): ClassFileNewExpression {
  if (!(value instanceof ClassFileNewExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castNewInitializedArray(value: Expression): NewInitializedArray {
  if (!(value instanceof NewInitializedArray)) {
    throw javaError("ClassCastException");
  }

  return value as NewInitializedArray;
}

function castObjectType(value: Type): ObjectType {
  if (!(value instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function castCastExpression(value: Expression): CastExpression {
  if (!(value instanceof CastExpression)) {
    throw javaError("ClassCastException");
  }

  return value;
}

export class AddCastExpressionVisitor extends AbstractJavaSyntaxVisitor {
  protected searchFirstLineNumberVisitor = new SearchFirstLineNumberVisitor();

  protected typeMaker: TypeMaker;
  protected typeBounds: Map<string | null, BaseType | null> | null = null;
  protected returnedType: Type | null = null;
  protected exceptionTypes: BaseType | null = null;
  protected type: Type | null = null;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.typeMaker = typeMaker;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const memberDeclarations = declaration.getMemberDeclarations() as unknown as {
      accept(visitor: AbstractJavaSyntaxVisitor): void;
    } | null;

    if (memberDeclarations !== null) {
      const previousTypeBounds = this.typeBounds;

      this.typeBounds = castClassFileBodyDeclaration(declaration).getTypeBounds();
      memberDeclarations.accept(this);
      this.typeBounds = previousTypeBounds;
    }
  }

  public override visitFieldDeclaration(declaration: FieldDeclaration): void {
    if ((declaration.getFlags() & DeclarationFlag.SYNTHETIC) === 0) {
      const previousType = this.type;

      this.type = declaration.getType();
      requireJavaReference(declaration.getFieldDeclarators()).accept(this);
      this.type = previousType;
    }
  }

  public override visitFieldDeclarator(declarator: FieldDeclarator): void {
    const variableInitializer = declarator.getVariableInitializer();

    if (variableInitializer !== null) {
      const extraDimension = declarator.getDimension();

      if (extraDimension === 0) {
        variableInitializer.accept(this);
      } else {
        const previousType = this.type;
        const currentType = requireJavaReference(this.type);

        this.type = currentType.createType((currentType.getDimension() + extraDimension) | 0);
        variableInitializer.accept(this);
        this.type = previousType;
      }
    }
  }

  public override visitStaticInitializerDeclaration(
    declaration: StaticInitializerDeclaration,
  ): void {
    const statements = declaration.getStatements();

    if (statements !== null) {
      const previousTypeBounds = this.typeBounds;

      this.typeBounds = castClassFileStaticInitializerDeclaration(declaration).getTypeBounds();
      statements.accept(this);
      this.typeBounds = previousTypeBounds;
    }
  }

  public override visitConstructorDeclaration(declaration: ConstructorDeclaration): void {
    if ((declaration.getFlags() & (DeclarationFlag.SYNTHETIC | DeclarationFlag.BRIDGE)) === 0) {
      const statements = declaration.getStatements();

      if (statements !== null) {
        const previousTypeBounds = this.typeBounds;
        const previousExceptionTypes = this.exceptionTypes;

        this.typeBounds = castClassFileConstructorDeclaration(declaration).getTypeBounds();
        this.exceptionTypes = declaration.getExceptionTypes();
        statements.accept(this);
        this.typeBounds = previousTypeBounds;
        this.exceptionTypes = previousExceptionTypes;
      }
    }
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    if ((declaration.getFlags() & (DeclarationFlag.SYNTHETIC | DeclarationFlag.BRIDGE)) === 0) {
      const statements = declaration.getStatements();

      if (statements !== null) {
        const previousTypeBounds = this.typeBounds;
        const previousReturnedType = this.returnedType;
        const previousExceptionTypes = this.exceptionTypes;

        this.typeBounds = castClassFileMethodDeclaration(declaration).getTypeBounds();
        this.returnedType = declaration.getReturnedType();
        this.exceptionTypes = declaration.getExceptionTypes();
        statements.accept(this);
        this.typeBounds = previousTypeBounds;
        this.returnedType = previousReturnedType;
        this.exceptionTypes = previousExceptionTypes;
      }
    }
  }

  public override visitLambdaIdentifiersExpression(expression: LambdaIdentifiersExpression): void {
    const statements = expression.getStatements();

    if (statements !== null) {
      const previousReturnedType = this.returnedType;

      this.returnedType = ObjectType.TYPE_OBJECT;
      statements.accept(this);
      this.returnedType = previousReturnedType;
    }
  }

  public override visitReturnExpressionStatement(statement: ReturnExpressionStatement): void {
    statement.setExpression(
      this.updateExpression(
        this.returnedType as Type,
        statement.getExpression(),
        false,
        true,
      ),
    );
  }

  public override visitThrowStatement(statement: ThrowStatement): void {
    if (this.exceptionTypes !== null && this.exceptionTypes.size() === 1) {
      const exceptionType = requireJavaReference(this.exceptionTypes.getFirst());
      const statementExpression = requireJavaReference(statement.getExpression());

      if (
        exceptionType.isGenericType() &&
        !javaEquals(statementExpression.getType(), exceptionType)
      ) {
        statement.setExpression(this.addCastExpression(exceptionType, statementExpression));
      }
    }
  }

  public override visitLocalVariableDeclaration(declaration: LocalVariableDeclaration): void {
    const previousType = this.type;

    this.type = declaration.getType();
    requireJavaReference(declaration.getLocalVariableDeclarators()).accept(this);
    this.type = previousType;
  }

  public override visitLocalVariableDeclarator(declarator: LocalVariableDeclarator): void {
    const variableInitializer = declarator.getVariableInitializer();

    if (variableInitializer !== null) {
      const extraDimension = declarator.getDimension();

      if (extraDimension === 0) {
        variableInitializer.accept(this);
      } else {
        const previousType = this.type;
        const currentType = requireJavaReference(this.type);

        this.type = currentType.createType((currentType.getDimension() + extraDimension) | 0);
        variableInitializer.accept(this);
        this.type = previousType;
      }
    }
  }

  public override visitArrayVariableInitializer(declaration: ArrayVariableInitializer): void {
    const currentType = requireJavaReference(this.type);

    if (currentType.getDimension() === 0) {
      this.acceptListDeclaration(declaration);
    } else {
      const previousType = this.type;

      this.type = currentType.createType((currentType.getDimension() - 1) | 0);
      this.acceptListDeclaration(declaration);
      this.type = previousType;
    }
  }

  public override visitExpressionVariableInitializer(
    declaration: ExpressionVariableInitializer,
  ): void {
    const expression = requireJavaReference(declaration.getExpression());

    if (expression.isNewInitializedArray()) {
      const newInitializedArray = castNewInitializedArray(expression);
      const previousType = this.type;

      this.type = newInitializedArray.getType();
      requireJavaReference(newInitializedArray.getArrayInitializer()).accept(this);
      this.type = previousType;
    } else {
      declaration.setExpression(
        this.updateExpression(this.type as Type, expression, false, true),
      );
    }
  }

  public override visitSuperConstructorInvocationExpression(
    expression: SuperConstructorInvocationExpression,
  ): void {
    const parameters = expression.getParameters() as BaseExpression | null;

    if (parameters !== null && parameters.size() > 0) {
      const typeMaker = requireJavaReference(this.typeMaker);
      const internalName = requireJavaReference(expression.getObjectType()).getInternalName();
      const unique = typeMaker.matchCount(internalName, "<init>", parameters.size(), true) <= 1;
      const forceCast =
        !unique &&
        typeMaker.matchCount(
          this.typeBounds as unknown as Map<string, BaseType>,
          internalName,
          "<init>",
          parameters,
          true,
        ) > 1;
      expression.setParameters(
        this.updateParameters(
          castClassFileSuperConstructorInvocationExpression(expression).getParameterTypes(),
          parameters,
          forceCast,
          unique,
        ),
      );
    }
  }

  public override visitConstructorInvocationExpression(
    expression: ConstructorInvocationExpression,
  ): void {
    const parameters = expression.getParameters() as BaseExpression | null;

    if (parameters !== null && parameters.size() > 0) {
      const typeMaker = requireJavaReference(this.typeMaker);
      const internalName = requireJavaReference(expression.getObjectType()).getInternalName();
      const unique = typeMaker.matchCount(internalName, "<init>", parameters.size(), true) <= 1;
      const forceCast =
        !unique &&
        typeMaker.matchCount(
          this.typeBounds as unknown as Map<string, BaseType>,
          internalName,
          "<init>",
          parameters,
          true,
        ) > 1;
      expression.setParameters(
        this.updateParameters(
          castClassFileConstructorInvocationExpression(expression).getParameterTypes(),
          parameters,
          forceCast,
          unique,
        ),
      );
    }
  }

  public override visitMethodInvocationExpression(expression: MethodInvocationExpression): void {
    const parameters = expression.getParameters() as BaseExpression | null;

    if (parameters !== null && parameters.size() > 0) {
      const typeMaker = requireJavaReference(this.typeMaker);
      const unique =
        typeMaker.matchCount(
          expression.getInternalTypeName(),
          expression.getName(),
          parameters.size(),
          false,
        ) <= 1;
      const forceCast =
        !unique &&
        typeMaker.matchCount(
          this.typeBounds as unknown as Map<string, BaseType>,
          expression.getInternalTypeName(),
          expression.getName(),
          parameters,
          false,
        ) > 1;
      expression.setParameters(
        this.updateParameters(
          castClassFileMethodInvocationExpression(expression).getParameterTypes(),
          parameters,
          forceCast,
          unique,
        ),
      );
    }

    requireJavaReference(expression.getExpression()).accept(this);
  }

  public override visitNewExpression(expression: NewExpression): void {
    const parameters = expression.getParameters() as BaseExpression | null;

    if (parameters !== null) {
      const typeMaker = requireJavaReference(this.typeMaker);
      const internalName = requireJavaReference(expression.getObjectType()).getInternalName();
      const unique = typeMaker.matchCount(internalName, "<init>", parameters.size(), true) <= 1;
      const forceCast =
        !unique &&
        typeMaker.matchCount(
          this.typeBounds as unknown as Map<string, BaseType>,
          internalName,
          "<init>",
          parameters,
          true,
        ) > 1;
      expression.setParameters(
        this.updateParameters(
          castClassFileNewExpression(expression).getParameterTypes(),
          parameters,
          forceCast,
          unique,
        ),
      );
    }
  }

  public override visitNewInitializedArray(expression: NewInitializedArray): void {
    const arrayInitializer = expression.getArrayInitializer();

    if (arrayInitializer !== null) {
      const previousType = this.type;

      this.type = expression.getType();
      arrayInitializer.accept(this);
      this.type = previousType;
    }
  }

  public override visitFieldReferenceExpression(expression: FieldReferenceExpression): void {
    const ownerExpression = expression.getExpression();

    if (ownerExpression !== null && !ownerExpression.isObjectTypeReferenceExpression()) {
      const type = requireJavaReference(
        requireJavaReference(this.typeMaker).makeFromInternalTypeName(
          expression.getInternalTypeName(),
        ),
      );

      if (type.getName() !== null) {
        expression.setExpression(this.updateExpression(type, ownerExpression, false, true));
      }
    }
  }

  public override visitBinaryOperatorExpression(expression: BinaryOperatorExpression): void {
    const leftExpression = requireJavaReference(expression.getLeftExpression());

    leftExpression.accept(this);

    const rightExpression = expression.getRightExpression();

    if (requireJavaReference(expression.getOperator()) === "=") {
      const assignedExpression = requireJavaReference(rightExpression);

      if (assignedExpression.isMethodInvocationExpression()) {
        const methodInvocation = castClassFileMethodInvocationExpression(assignedExpression);

        if (methodInvocation.getTypeParameters() !== null) {
          assignedExpression.accept(this);
          return;
        }
      }

      expression.setRightExpression(
        this.updateExpression(
          leftExpression.getType(),
          assignedExpression,
          false,
          true,
        ),
      );
      return;
    }

    requireJavaReference(rightExpression).accept(this);
  }

  public override visitTernaryOperatorExpression(expression: TernaryOperatorExpression): void {
    const expressionType = expression.getType();

    requireJavaReference(expression.getCondition()).accept(this);
    expression.setTrueExpression(
      this.updateExpression(expressionType, expression.getTrueExpression(), false, true),
    );
    expression.setFalseExpression(
      this.updateExpression(expressionType, expression.getFalseExpression(), false, true),
    );
  }

  protected updateParameters(
    types: BaseType | null,
    expressions: BaseExpression | null,
    forceCast: boolean,
    unique: boolean,
  ): BaseExpression | null {
    if (expressions !== null) {
      if (expressions.isList()) {
        const typeList = requireJavaReference(types).getList();
        const expressionList = requireJavaReference(
          expressions.getList() as DefaultList<Expression> | null,
        );

        for (let index = expressionList.size() - 1; index >= 0; index--) {
          expressionList.set(
            index,
            this.updateParameter(typeList.get(index), expressionList.get(index), forceCast, unique),
          );
        }
      } else {
        expressions = this.updateParameter(
          requireJavaReference(types).getFirst(),
          expressions.getFirst(),
          forceCast,
          unique,
        );
      }
    }

    return expressions;
  }

  private updateParameter(
    type: Type,
    expression: Expression,
    forceCast: boolean,
    unique: boolean,
  ): Expression {
    expression = this.updateExpression(type, expression, forceCast, unique);

    if (type === PrimitiveType.TYPE_BYTE) {
      if (expression.isIntegerConstantExpression()) {
        expression = new CastExpression(PrimitiveType.TYPE_BYTE, expression);
      } else if (expression.isTernaryOperatorExpression()) {
        let branch = requireJavaReference(expression.getTrueExpression());

        if (branch.isIntegerConstantExpression() || branch.isTernaryOperatorExpression()) {
          expression = new CastExpression(PrimitiveType.TYPE_BYTE, expression);
        } else {
          branch = requireJavaReference(expression.getFalseExpression());

          if (branch.isIntegerConstantExpression() || branch.isTernaryOperatorExpression()) {
            expression = new CastExpression(PrimitiveType.TYPE_BYTE, expression);
          }
        }
      }
    }

    return expression;
  }

  private updateExpression(
    type: Type,
    expression: Expression,
    forceCast: boolean,
    unique: boolean,
  ): Expression {
    expression = requireJavaReference(expression);

    if (expression.isNullExpression()) {
      if (forceCast) {
        this.searchFirstLineNumberVisitor.init();
        expression.accept(this.searchFirstLineNumberVisitor);
        expression = new CastExpression(
          this.searchFirstLineNumberVisitor.getLineNumber(),
          type,
          expression,
        );
      }
    } else {
      const expressionType = expression.getType();

      if (!javaEquals(expressionType, type)) {
        const expectedType = requireJavaReference(type);

        if (expectedType.isObjectType()) {
          if (expressionType.isObjectType()) {
            const objectType = castObjectType(expectedType);
            const expressionObjectType = castObjectType(expressionType);

            if (forceCast && !objectType.rawEquals(expressionObjectType)) {
              if (expression.isNewExpression()) {
                const newExpression = castClassFileNewExpression(expression);
                newExpression.setObjectType(
                  requireJavaReference(newExpression.getObjectType()).createType(null),
                );
              }
              expression = this.addCastExpression(objectType, expression);
            } else if (
              !ObjectType.TYPE_OBJECT.equals(expectedType) &&
              !requireJavaReference(this.typeMaker).isAssignable(
                this.typeBounds as unknown as Map<string, BaseType>,
                objectType,
                expressionObjectType,
              )
            ) {
              const expectedTypeArguments = objectType.getTypeArguments();
              const expressionTypeArguments = expressionObjectType.getTypeArguments();
              let castType: Type = expectedType;

              if (
                expectedTypeArguments !== null &&
                expressionTypeArguments !== null &&
                !expectedTypeArguments.isTypeArgumentAssignableFrom(
                  this.typeBounds as unknown as Map<string, BaseType>,
                  expressionTypeArguments,
                )
              ) {
                castType = objectType.createType(null);
              }
              expression = this.addCastExpression(castType, expression);
            }
          } else if (
            expressionType.isGenericType() &&
            !ObjectType.TYPE_OBJECT.equals(expectedType)
          ) {
            expression = this.addCastExpression(expectedType, expression);
          }
        } else if (expectedType.isGenericType()) {
          if (expressionType.isObjectType() || expressionType.isGenericType()) {
            expression = this.addCastExpression(expectedType, expression);
          }
        }
      }

      if (expression.isCastExpression()) {
        const castInnerType = requireJavaReference(
          requireJavaReference(expression.getExpression()).getType(),
        );
        const expectedType = requireJavaReference(type);

        if (expectedType.isObjectType() && castInnerType.isObjectType()) {
          const expectedObjectType = castObjectType(expectedType);
          const castInnerObjectType = castObjectType(castInnerType);

          if (expectedObjectType.equals(castInnerObjectType)) {
            expression = expression.getExpression();
          } else if (
            unique &&
            requireJavaReference(this.typeMaker).isAssignable(
              this.typeBounds as unknown as Map<string, BaseType>,
              expectedObjectType,
              castInnerObjectType,
            )
          ) {
            expression = expression.getExpression();
          }
        }
      }

      requireJavaReference(expression).accept(this);
    }

    return expression;
  }

  private addCastExpression(type: Type, expression: Expression): Expression {
    if (expression.isCastExpression()) {
      if (
        javaEquals(
          type,
          requireJavaReference(expression.getExpression()).getType(),
        )
      ) {
        return expression.getExpression();
      }

      const castExpression = castCastExpression(expression);
      castExpression.setType(type);
      return castExpression;
    }

    this.searchFirstLineNumberVisitor.init();
    expression.accept(this.searchFirstLineNumberVisitor);
    return new CastExpression(
      this.searchFirstLineNumberVisitor.getLineNumber(),
      type,
      expression,
    );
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
}
