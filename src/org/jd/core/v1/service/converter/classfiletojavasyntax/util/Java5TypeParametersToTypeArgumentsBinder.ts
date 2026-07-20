/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { BooleanExpression } from "../../../../model/javasyntax/expression/BooleanExpression.ts";
import type { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import type { CommentExpression } from "../../../../model/javasyntax/expression/CommentExpression.ts";
import type { ConstructorInvocationExpression } from "../../../../model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import type { EnumConstantReferenceExpression } from "../../../../model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import type { ExpressionVisitor } from "../../../../model/javasyntax/expression/ExpressionVisitor.ts";
import type { Expressions } from "../../../../model/javasyntax/expression/Expressions.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import type { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import type { InstanceOfExpression } from "../../../../model/javasyntax/expression/InstanceOfExpression.ts";
import type { LambdaFormalParametersExpression } from "../../../../model/javasyntax/expression/LambdaFormalParametersExpression.ts";
import type { LambdaIdentifiersExpression } from "../../../../model/javasyntax/expression/LambdaIdentifiersExpression.ts";
import type { LengthExpression } from "../../../../model/javasyntax/expression/LengthExpression.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import { AbstractNopExpressionVisitor } from "../../../../model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import type { MethodReferenceExpression } from "../../../../model/javasyntax/expression/MethodReferenceExpression.ts";
import type { NewArray } from "../../../../model/javasyntax/expression/NewArray.ts";
import type { NewExpression } from "../../../../model/javasyntax/expression/NewExpression.ts";
import type { NewInitializedArray } from "../../../../model/javasyntax/expression/NewInitializedArray.ts";
import type { NoExpression } from "../../../../model/javasyntax/expression/NoExpression.ts";
import type { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import type { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import type { ParenthesesExpression } from "../../../../model/javasyntax/expression/ParenthesesExpression.ts";
import type { PostOperatorExpression } from "../../../../model/javasyntax/expression/PostOperatorExpression.ts";
import type { PreOperatorExpression } from "../../../../model/javasyntax/expression/PreOperatorExpression.ts";
import type { StringConstantExpression } from "../../../../model/javasyntax/expression/StringConstantExpression.ts";
import type { SuperConstructorInvocationExpression } from "../../../../model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import type { SuperExpression } from "../../../../model/javasyntax/expression/SuperExpression.ts";
import type { TernaryOperatorExpression } from "../../../../model/javasyntax/expression/TernaryOperatorExpression.ts";
import type { ThisExpression } from "../../../../model/javasyntax/expression/ThisExpression.ts";
import type { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import type { BaseTypeParameter } from "../../../../model/javasyntax/type/BaseTypeParameter.ts";
import { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../../../model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import type { TypeParameter } from "../../../../model/javasyntax/type/TypeParameter.ts";
import type { TypeVisitor } from "../../../../model/javasyntax/type/TypeVisitor.ts";
import { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileMethodInvocationExpression } from "../model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ClassFileNewExpression } from "../model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";
import { BaseTypeToTypeArgumentVisitor } from "../visitor/BaseTypeToTypeArgumentVisitor.ts";
import { BindTypeParametersToNonWildcardTypeArgumentsVisitor } from "../visitor/BindTypeParametersToNonWildcardTypeArgumentsVisitor.ts";
import { BindTypesToTypesVisitor } from "../visitor/BindTypesToTypesVisitor.ts";
import { GetTypeArgumentVisitor } from "../visitor/GetTypeArgumentVisitor.ts";
import { PopulateBindingsWithTypeArgumentVisitor } from "../visitor/PopulateBindingsWithTypeArgumentVisitor.ts";
import { PopulateBindingsWithTypeParameterVisitor } from "../visitor/PopulateBindingsWithTypeParameterVisitor.ts";
import { SearchInTypeArgumentVisitor } from "../visitor/SearchInTypeArgumentVisitor.ts";
import { TypeArgumentToTypeVisitor } from "../visitor/TypeArgumentToTypeVisitor.ts";
import { AbstractTypeParametersToTypeArgumentsBinder } from "./AbstractTypeParametersToTypeArgumentsBinder.ts";
import type { MethodTypes, TypeMaker, TypeTypes } from "./TypeMaker.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireReference<Value>(value: Value | null | undefined): Value {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function javaEquals(left: object, right: unknown): boolean {
  const equals = (left as { equals?: (other: unknown) => boolean }).equals;
  return typeof equals === "function" ? equals.call(left, right) : left === right;
}

function castType(value: BaseType | TypeArgument | null | undefined): Type {
  if (value === null || value === undefined) {
    return value as unknown as Type;
  }
  const candidate = value as Partial<Record<keyof Type, unknown>>;
  if (
    typeof candidate.getName !== "function" ||
    typeof candidate.getDescriptor !== "function" ||
    typeof candidate.getDimension !== "function" ||
    typeof candidate.createType !== "function" ||
    typeof candidate.acceptTypeVisitor !== "function"
  ) {
    throw javaError("ClassCastException");
  }
  return value as Type;
}

function castObjectType(value: Type | BaseType | null | undefined): ObjectType {
  if (value === null || value === undefined) {
    return value as unknown as ObjectType;
  }
  if (!(value instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }
  return value;
}

function castMethodInvocationExpression(
  expression: Expression,
): ClassFileMethodInvocationExpression {
  if (!(expression instanceof ClassFileMethodInvocationExpression)) {
    throw javaError("ClassCastException");
  }
  return expression;
}

function castNewExpression(expression: Expression): ClassFileNewExpression {
  if (!(expression instanceof ClassFileNewExpression)) {
    throw javaError("ClassCastException");
  }
  return expression;
}

function castLocalVariableReferenceExpression(
  expression: Expression,
): ClassFileLocalVariableReferenceExpression {
  if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }
  return expression;
}

function acceptExpression(
  expression: Expression | null | undefined,
  visitor: ExpressionVisitor,
): void {
  requireReference(expression).accept(visitor);
}

function acceptType(
  type: BaseType | null | undefined,
  visitor: unknown,
): void {
  requireReference(type).acceptTypeVisitor(visitor as TypeVisitor);
}

function acceptTypeArgument(
  typeArgument: BaseTypeArgument | TypeArgument | null | undefined,
  visitor: TypeArgumentToTypeVisitor,
): void {
  requireReference(typeArgument).acceptTypeArgumentVisitor(visitor);
}

function acceptTypeParameters(
  typeParameters: BaseTypeParameter | null | undefined,
  visitor:
    | PopulateBindingsWithTypeParameterVisitor
    | BindTypeParametersToNonWildcardTypeArgumentsVisitor,
): void {
  requireReference(typeParameters).accept(visitor);
}

class RemoveNonWildcardTypeArgumentsVisitor extends AbstractNopExpressionVisitor {
  public override visitMethodInvocationExpression(
    expression: Expression,
  ): void {
    if (!(expression instanceof MethodInvocationExpression)) {
      throw javaError("ClassCastException");
    }
    expression.setNonWildcardTypeArguments(null);
  }
}

export class Java5TypeParametersToTypeArgumentsBinder
  extends AbstractTypeParametersToTypeArgumentsBinder
  implements ExpressionVisitor
{
  protected static readonly REMOVE_NON_WILDCARD_TYPE_ARGUMENTS_VISITOR =
    new RemoveNonWildcardTypeArgumentsVisitor();

  protected populateBindingsWithTypeParameterVisitor =
    new PopulateBindingsWithTypeParameterVisitor();
  protected bindTypesToTypesVisitor = new BindTypesToTypesVisitor();
  protected searchInTypeArgumentVisitor = new SearchInTypeArgumentVisitor();
  protected typeArgumentToTypeVisitor = new TypeArgumentToTypeVisitor();
  protected baseTypeToTypeArgumentVisitor = new BaseTypeToTypeArgumentVisitor();
  protected getTypeArgumentVisitor = new GetTypeArgumentVisitor();
  protected bindTypeParametersToNonWildcardTypeArgumentsVisitor =
    new BindTypeParametersToNonWildcardTypeArgumentsVisitor();

  protected typeMaker: TypeMaker;
  protected internalTypeName: string;
  protected staticMethod: boolean;
  protected populateBindingsWithTypeArgumentVisitor: PopulateBindingsWithTypeArgumentVisitor;
  protected contextualBindings: Map<string | null, TypeArgument | null> | null;
  protected contextualTypeBounds: Map<string | null, BaseType | null> | null;
  protected type: Type | null = null;

  public constructor(
    typeMaker: TypeMaker,
    internalTypeName: string,
    comd: ClassFileConstructorOrMethodDeclaration,
  ) {
    super();
    this.typeMaker = typeMaker;
    this.internalTypeName = internalTypeName;
    const declaration = requireReference(comd);
    this.staticMethod =
      (declaration.getFlags() & DeclarationFlag.STATIC) !== 0;
    this.populateBindingsWithTypeArgumentVisitor =
      new PopulateBindingsWithTypeArgumentVisitor(typeMaker);
    this.contextualBindings = declaration.getBindings();
    this.contextualTypeBounds = declaration.getTypeBounds();
  }

  public override newConstructorInvocationExpression(
    lineNumber: number,
    objectType: ObjectType,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileConstructorInvocationExpression {
    const resolvedMethodTypes = requireReference(methodTypes);
    const bindings = new Map<string | null, TypeArgument | null>();
    let parameterTypes = Java5TypeParametersToTypeArgumentsBinder.clone(
      resolvedMethodTypes.parameterTypes,
    );
    const methodTypeParameters = resolvedMethodTypes.typeParameters;

    this.populateBindings(
      bindings,
      null,
      null,
      null,
      methodTypeParameters,
      ObjectType.TYPE_OBJECT,
      null,
      null,
      null,
    );

    parameterTypes = this.bind(bindings, parameterTypes);
    this.bindParameters(parameterTypes, parameters);

    return new ClassFileConstructorInvocationExpression(
      lineNumber,
      objectType,
      descriptor,
      parameterTypes,
      parameters,
    );
  }

  public override newSuperConstructorInvocationExpression(
    lineNumber: number,
    objectType: ObjectType,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileSuperConstructorInvocationExpression {
    const resolvedMethodTypes = requireReference(methodTypes);
    let parameterTypes = Java5TypeParametersToTypeArgumentsBinder.clone(
      resolvedMethodTypes.parameterTypes,
    );
    let bindings = this.contextualBindings;
    const typeTypes = requireReference(this.typeMaker).makeTypeTypes(
      this.internalTypeName,
    );

    if (
      typeTypes !== null &&
      typeTypes.superType !== null &&
      typeTypes.superType.getTypeArguments() !== null
    ) {
      const superTypeTypes = requireReference(this.typeMaker).makeTypeTypes(
        requireReference(objectType).getInternalName(),
      );

      if (superTypeTypes !== null) {
        bindings = new Map<string | null, TypeArgument | null>();
        this.populateBindings(
          bindings,
          null,
          superTypeTypes.typeParameters,
          typeTypes.superType.getTypeArguments(),
          resolvedMethodTypes.typeParameters,
          ObjectType.TYPE_OBJECT,
          null,
          null,
          null,
        );
      }
    }

    parameterTypes = this.bind(requireReference(bindings), parameterTypes);
    this.bindParameters(parameterTypes, parameters);

    return new ClassFileSuperConstructorInvocationExpression(
      lineNumber,
      objectType,
      descriptor,
      parameterTypes,
      parameters,
    );
  }

  public override newMethodInvocationExpression(
    lineNumber: number,
    expression: Expression,
    objectType: ObjectType,
    name: string,
    descriptor: string,
    methodTypes: MethodTypes,
    parameters: BaseExpression | null,
  ): ClassFileMethodInvocationExpression {
    const resolvedMethodTypes = requireReference(methodTypes);
    return new ClassFileMethodInvocationExpression(
      lineNumber,
      resolvedMethodTypes.typeParameters,
      resolvedMethodTypes.returnedType as Type,
      expression,
      requireReference(objectType).getInternalName(),
      name,
      descriptor,
      Java5TypeParametersToTypeArgumentsBinder.clone(
        resolvedMethodTypes.parameterTypes,
      ),
      parameters,
    );
  }

  public override newFieldReferenceExpression(
    lineNumber: number,
    type: Type,
    expression: Expression,
    objectType: ObjectType,
    name: string,
    descriptor: string,
  ): FieldReferenceExpression {
    const expressionType = requireReference(expression).getType();

    if (requireReference(expressionType).isObjectType()) {
      const expressionObjectType = castObjectType(expressionType);
      if (
        this.staticMethod ||
        requireReference(expressionObjectType.getInternalName()) !==
          this.internalTypeName
      ) {
        if (requireReference(type).isObjectType()) {
          const objectFieldType = castObjectType(type);
          if (objectFieldType.getTypeArguments() !== null) {
            const typeTypes = requireReference(this.typeMaker).makeTypeTypes(
              expressionObjectType.getInternalName(),
            );
            if (typeTypes === null) {
              type = castType(
                this.bind(requireReference(this.contextualBindings), type),
              );
            } else {
              const bindings = new Map<
                string | null,
                TypeArgument | null
              >();
              const partialBinding = this.populateBindings(
                bindings,
                expression,
                typeTypes.typeParameters,
                expressionObjectType.getTypeArguments(),
                null,
                ObjectType.TYPE_OBJECT,
                null,
                null,
                null,
              );
              if (!partialBinding) {
                type = castType(this.bind(bindings, type));
              }
            }
          }
        }
      }
    }

    return new FieldReferenceExpression(
      lineNumber,
      type,
      expression,
      requireReference(objectType).getInternalName(),
      name,
      descriptor,
    );
  }

  public override bindParameterTypesWithArgumentTypes(
    type: Type,
    expression: Expression,
  ): void {
    this.type = type;
    acceptExpression(expression, this);
    acceptExpression(
      expression,
      Java5TypeParametersToTypeArgumentsBinder.REMOVE_NON_WILDCARD_TYPE_ARGUMENTS_VISITOR,
    );
  }

  protected checkTypeArguments(
    type: Type,
    localVariable: AbstractLocalVariable,
  ): Type {
    if (requireReference(type).isObjectType()) {
      const objectType = castObjectType(type);
      if (objectType.getTypeArguments() !== null) {
        const localVariableType = requireReference(localVariable).getType();
        if (requireReference(localVariableType).isObjectType()) {
          const localVariableObjectType = castObjectType(localVariableType);
          const typeTypes = requireReference(this.typeMaker).makeTypeTypes(
            localVariableObjectType.getInternalName(),
          );
          if (typeTypes !== null && typeTypes.typeParameters === null) {
            type = castObjectType(type).createType(null) as Type;
          }
        }
      }
    }
    return type;
  }

  protected bindParameters(
    parameterTypes: BaseType | null,
    parameters: BaseExpression | null,
  ): void {
    if (parameterTypes !== null) {
      const resolvedParameters = requireReference(parameters);
      if (parameterTypes.isList() && resolvedParameters.isList()) {
        const parameterTypesIterator = parameterTypes.iterator();
        const parametersIterator = resolvedParameters.iterator();
        while (parametersIterator.hasNext()) {
          const parameter = parametersIterator.next();
          this.type = parameterTypesIterator.next();
          acceptExpression(parameter, this);
          acceptExpression(
            parameter,
            Java5TypeParametersToTypeArgumentsBinder.REMOVE_NON_WILDCARD_TYPE_ARGUMENTS_VISITOR,
          );
        }
      } else {
        const parameter = requireReference(parameters).getFirst();
        this.type = parameterTypes.getFirst();
        acceptExpression(parameter, this);
        acceptExpression(
          parameter,
          Java5TypeParametersToTypeArgumentsBinder.REMOVE_NON_WILDCARD_TYPE_ARGUMENTS_VISITOR,
        );
      }
    }
  }

  protected populateBindings(
    bindings: Map<string | null, TypeArgument | null>,
    expression: Expression | null,
    typeParameters: BaseTypeParameter | null,
    typeArguments: BaseTypeArgument | null,
    methodTypeParameters: BaseTypeParameter | null,
    returnType: Type,
    returnExpressionType: Type | null,
    parameterTypes: BaseType | null,
    parameters: BaseExpression | null,
  ): boolean {
    const typeBounds = new Map<string | null, BaseType | null>();
    const statik =
      expression !== null && expression.isObjectTypeReferenceExpression();

    if (!statik) {
      for (const [key, value] of requireReference(this.contextualBindings)) {
        bindings.set(key, value);
      }

      if (typeParameters !== null) {
        this.populateBindingsWithTypeParameterVisitor.init(bindings, typeBounds);
        acceptTypeParameters(
          typeParameters,
          this.populateBindingsWithTypeParameterVisitor,
        );

        if (typeArguments !== null) {
          if (typeParameters.isList() && typeArguments.isTypeArgumentList()) {
            const iteratorTypeParameter = typeParameters.iterator();
            const iteratorTypeArgument =
              typeArguments.getTypeArgumentList().iterator();
            while (iteratorTypeParameter.hasNext()) {
              const typeParameter = requireReference(
                iteratorTypeParameter.next() as TypeParameter | null,
              );
              bindings.set(
                typeParameter.getIdentifier(),
                iteratorTypeArgument.next(),
              );
            }
          } else {
            const typeParameter = requireReference(
              typeParameters.getFirst() as TypeParameter | null,
            );
            bindings.set(
              typeParameter.getIdentifier(),
              typeArguments.getTypeArgumentFirst(),
            );
          }
        }
      }
    }

    if (methodTypeParameters !== null) {
      this.populateBindingsWithTypeParameterVisitor.init(bindings, typeBounds);
      acceptTypeParameters(
        methodTypeParameters,
        this.populateBindingsWithTypeParameterVisitor,
      );
    }

    if (
      !ObjectType.TYPE_OBJECT.equals(returnType) &&
      returnExpressionType !== null
    ) {
      this.populateBindingsWithTypeArgumentVisitor.init(
        this.contextualTypeBounds as Map<string | null, BaseType | null>,
        bindings,
        typeBounds,
        returnType,
      );
      requireReference(returnExpressionType).acceptTypeArgumentVisitor(
        this.populateBindingsWithTypeArgumentVisitor,
      );
    }

    if (parameterTypes !== null) {
      const resolvedParameters = requireReference(parameters);
      if (parameterTypes.isList() && resolvedParameters.isList()) {
        const parameterTypesIterator = parameterTypes.iterator();
        const parametersIterator = resolvedParameters.iterator();
        while (parametersIterator.hasNext()) {
          this.populateBindingsWithTypeArgument(
            bindings,
            typeBounds,
            parameterTypesIterator.next(),
            parametersIterator.next(),
          );
        }
      } else {
        this.populateBindingsWithTypeArgument(
          bindings,
          typeBounds,
          parameterTypes.getFirst(),
          requireReference(parameters).getFirst(),
        );
      }
    }

    let bindingsContainsNull = false;
    for (const value of bindings.values()) {
      if (value === null) {
        bindingsContainsNull = true;
        break;
      }
    }

    if (bindingsContainsNull) {
      if (this.eraseTypeArguments(expression, typeParameters, typeArguments)) {
        for (const key of bindings.keys()) {
          bindings.set(key, null);
        }
      } else {
        for (const [key, value] of bindings) {
          if (value === null) {
            let baseType = typeBounds.get(key) ?? null;
            if (baseType === null) {
              bindings.set(
                key,
                WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
              );
            } else {
              this.bindTypesToTypesVisitor.setBindings(bindings);
              this.bindTypesToTypesVisitor.init();
              acceptType(baseType, this.bindTypesToTypesVisitor);
              baseType = this.bindTypesToTypesVisitor.getType();

              this.baseTypeToTypeArgumentVisitor.init();
              acceptType(baseType, this.baseTypeToTypeArgumentVisitor);
              bindings.set(
                key,
                this.baseTypeToTypeArgumentVisitor.getTypeArgument(),
              );
            }
          }
        }
      }
    }

    return bindingsContainsNull;
  }

  protected eraseTypeArguments(
    expression: Expression | null,
    typeParameters: BaseTypeParameter | null,
    typeArguments: BaseTypeArgument | null,
  ): boolean {
    if (
      typeParameters !== null &&
      typeArguments === null &&
      expression !== null
    ) {
      if (expression.isCastExpression()) {
        expression = expression.getExpression();
      }
      if (
        expression.isFieldReferenceExpression() ||
        expression.isMethodInvocationExpression() ||
        expression.isLocalVariableReferenceExpression()
      ) {
        return true;
      }
    }
    return false;
  }

  protected populateBindingsWithTypeArgument(
    bindings: Map<string | null, TypeArgument | null>,
    typeBounds: Map<string | null, BaseType | null>,
    type: Type,
    expression: Expression,
  ): void {
    const expressionType = this.getExpressionType(expression);
    if (
      expressionType !== null &&
      expressionType !== ObjectType.TYPE_UNDEFINED_OBJECT
    ) {
      this.populateBindingsWithTypeArgumentVisitor.init(
        this.contextualTypeBounds as Map<string | null, BaseType | null>,
        bindings,
        typeBounds,
        expressionType,
      );
      requireReference(type).acceptTypeArgumentVisitor(
        this.populateBindingsWithTypeArgumentVisitor,
      );
    }
  }

  protected bind(
    bindings: Map<string | null, TypeArgument | null>,
    parameterTypes: BaseType | null,
  ): BaseType | null {
    if (parameterTypes !== null && bindings.size !== 0) {
      this.bindTypesToTypesVisitor.setBindings(bindings);
      this.bindTypesToTypesVisitor.init();
      acceptType(parameterTypes, this.bindTypesToTypesVisitor);
      parameterTypes = this.bindTypesToTypesVisitor.getType();
    }
    return parameterTypes;
  }

  protected getExpressionType(expression: Expression): Type | null {
    if (requireReference(expression).isMethodInvocationExpression()) {
      return this.getMethodInvocationExpressionType(
        castMethodInvocationExpression(expression),
      );
    }
    if (expression.isNewExpression()) {
      return this.getNewExpressionType(castNewExpression(expression));
    }
    return expression.getType();
  }

  protected getMethodInvocationExpressionType(
    expression: ClassFileMethodInvocationExpression,
  ): Type | null {
    const type = expression.getType();
    this.searchInTypeArgumentVisitor.init();
    acceptType(type, this.searchInTypeArgumentVisitor);
    if (!this.searchInTypeArgumentVisitor.containsGeneric()) {
      return type;
    }
    if (expression.getTypeParameters() !== null) {
      return null;
    }
    if (
      this.staticMethod ||
      requireReference(expression.getInternalTypeName()) !== this.internalTypeName
    ) {
      const typeTypes = requireReference(this.typeMaker).makeTypeTypes(
        expression.getInternalTypeName(),
      );
      if (typeTypes !== null && typeTypes.typeParameters !== null) {
        return null;
      }
    }
    return type;
  }

  protected getNewExpressionType(expression: ClassFileNewExpression): Type | null {
    const objectType = requireReference(expression.getObjectType());
    if (
      this.staticMethod ||
      requireReference(objectType.getInternalName()) !== this.internalTypeName
    ) {
      const typeTypes = requireReference(this.typeMaker).makeTypeTypes(
        objectType.getInternalName(),
      );
      if (typeTypes !== null && typeTypes.typeParameters !== null) {
        return null;
      }
    }
    return objectType;
  }

  public visitMethodInvocationExpression(expression: Expression): void {
    const methodInvocation = castMethodInvocationExpression(expression);
    if (!methodInvocation.isBound()) {
      let parameterTypes = methodInvocation.getParameterTypes();
      const parameters = methodInvocation.getParameters() as BaseExpression | null;
      const target = methodInvocation.getExpression();
      let expressionType = requireReference(target).getType();

      if (
        this.staticMethod ||
        methodInvocation.getTypeParameters() !== null ||
        requireReference(methodInvocation.getInternalTypeName()) !==
          this.internalTypeName
      ) {
        let typeTypes: TypeTypes | null = requireReference(
          this.typeMaker,
        ).makeTypeTypes(methodInvocation.getInternalTypeName());

        if (typeTypes !== null) {
          const typeParameters = typeTypes.typeParameters;
          const methodTypeParameters = methodInvocation.getTypeParameters();
          let typeArguments: BaseTypeArgument | null;

          if (target.isSuperExpression()) {
            typeTypes = requireReference(this.typeMaker).makeTypeTypes(
              this.internalTypeName,
            );
            typeArguments =
              typeTypes === null || typeTypes.superType === null
                ? null
                : typeTypes.superType.getTypeArguments();
          } else if (target.isMethodInvocationExpression()) {
            const targetType = this.getMethodInvocationExpressionType(
              castMethodInvocationExpression(target),
            );
            typeArguments =
              targetType !== null && targetType.isObjectType()
                ? castObjectType(targetType).getTypeArguments()
                : null;
          } else if (requireReference(expressionType).isGenericType()) {
            const typeBound = requireReference(
              this.contextualTypeBounds,
            ).get(expressionType.getName()) ?? null;
            if (typeBound !== null) {
              this.getTypeArgumentVisitor.init();
              acceptType(typeBound, this.getTypeArgumentVisitor);
              typeArguments = this.getTypeArgumentVisitor.getTypeArguments();
            } else {
              typeArguments = null;
            }
          } else {
            typeArguments = castObjectType(expressionType).getTypeArguments();
          }

          let returnExpressionType = methodInvocation.getType();
          const expectedType = requireReference(this.type);
          if (
            expectedType.isObjectType() &&
            requireReference(returnExpressionType).isObjectType()
          ) {
            const searched = requireReference(
              this.typeMaker,
            ).searchSuperParameterizedType(
              castObjectType(expectedType),
              castObjectType(returnExpressionType),
            );
            returnExpressionType = searched ?? methodInvocation.getType();
          }

          const bindings = new Map<string | null, TypeArgument | null>();
          const partialBinding = this.populateBindings(
            bindings,
            target,
            typeParameters,
            typeArguments,
            methodTypeParameters,
            expectedType,
            returnExpressionType,
            parameterTypes,
            parameters,
          );

          parameterTypes = this.bind(bindings, parameterTypes);
          methodInvocation.setParameterTypes(parameterTypes);
          methodInvocation.setType(
            castType(this.bind(bindings, methodInvocation.getType())),
          );

          if (methodTypeParameters !== null && !partialBinding) {
            this.bindTypeParametersToNonWildcardTypeArgumentsVisitor.init(
              bindings,
            );
            acceptTypeParameters(
              methodTypeParameters,
              this.bindTypeParametersToNonWildcardTypeArgumentsVisitor,
            );
            methodInvocation.setNonWildcardTypeArguments(
              this.bindTypeParametersToNonWildcardTypeArgumentsVisitor.getTypeArgument(),
            );
          }

          if (requireReference(expressionType).isObjectType()) {
            const expressionObjectType = castObjectType(expressionType);
            if (bindings.size === 0 || partialBinding) {
              expressionType = expressionObjectType.createType(null) as Type;
            } else if (
              target.isObjectTypeReferenceExpression() ||
              typeParameters === null
            ) {
              expressionType = expressionObjectType.createType(null) as Type;
            } else if (typeParameters.isList()) {
              const typeArgumentsList = new TypeArguments(typeParameters.size());
              for (const typeParameter of typeParameters as unknown as Iterable<TypeParameter>) {
                typeArgumentsList.add(
                  (bindings.get(requireReference(typeParameter).getIdentifier()) ??
                    null) as TypeArgument,
                );
              }
              expressionType = expressionObjectType.createType(
                typeArgumentsList,
              ) as Type;
            } else {
              const firstTypeParameter = requireReference(
                typeParameters.getFirst() as TypeParameter | null,
              );
              expressionType = expressionObjectType.createType(
                bindings.get(firstTypeParameter.getIdentifier()) ?? null,
              ) as Type;
            }
          } else if (expressionType.isGenericType()) {
            if (bindings.size === 0 || partialBinding) {
              expressionType = ObjectType.TYPE_OBJECT;
            } else {
              const typeArgument =
                bindings.get(expressionType.getName()) ?? null;
              if (typeArgument === null) {
                expressionType = ObjectType.TYPE_OBJECT;
              } else {
                this.typeArgumentToTypeVisitor.init();
                acceptTypeArgument(
                  typeArgument,
                  this.typeArgumentToTypeVisitor,
                );
                expressionType = this.typeArgumentToTypeVisitor.getType() as Type;
              }
            }
          }
        }
      }

      this.type = expressionType;
      acceptExpression(target, this);
      this.bindParameters(parameterTypes, parameters);
      methodInvocation.setBound(true);
    }
  }

  public visitLocalVariableReferenceExpression(expression: Expression): void {
    const localVariable = castLocalVariableReferenceExpression(
      expression,
    ).getLocalVariable();
    if (requireReference(localVariable).getFromOffset() > 0) {
      localVariable.typeOnLeft(
        this.contextualTypeBounds as Map<string, BaseType>,
        this.checkTypeArguments(requireReference(this.type), localVariable),
      );
    }
  }

  public visitNewExpression(expression: Expression): void {
    const newExpression = castNewExpression(expression);
    if (!newExpression.isBound()) {
      let parameterTypes = newExpression.getParameterTypes();
      const parameters = newExpression.getParameters() as BaseExpression | null;
      let newObjectType = requireReference(newExpression.getObjectType());

      if (
        this.staticMethod ||
        requireReference(newObjectType.getInternalName()) !== this.internalTypeName
      ) {
        const typeTypes = requireReference(this.typeMaker).makeTypeTypes(
          newObjectType.getInternalName(),
        );
        if (typeTypes !== null) {
          const typeParameters = typeTypes.typeParameters;
          const typeArguments = newObjectType.getTypeArguments();

          if (typeParameters !== null && typeArguments === null) {
            if (typeParameters.isList()) {
              const argumentsList = new TypeArguments(typeParameters.size());
              for (const typeParameter of typeParameters as unknown as Iterable<TypeParameter>) {
                argumentsList.add(
                  new GenericType(requireReference(typeParameter).getIdentifier()),
                );
              }
              newObjectType = newObjectType.createType(
                argumentsList,
              ) as ObjectType;
            } else {
              const first = requireReference(
                typeParameters.getFirst() as TypeParameter | null,
              );
              newObjectType = newObjectType.createType(
                new GenericType(first.getIdentifier()),
              ) as ObjectType;
            }
          }

          let returnExpressionType: Type = newObjectType;
          const expectedType = requireReference(this.type);
          if (expectedType.isObjectType()) {
            returnExpressionType =
              requireReference(this.typeMaker).searchSuperParameterizedType(
                castObjectType(expectedType),
                newObjectType,
              ) ?? newObjectType;
          }

          const bindings = new Map<string | null, TypeArgument | null>();
          const partialBinding = this.populateBindings(
            bindings,
            null,
            typeParameters,
            typeArguments,
            null,
            expectedType,
            returnExpressionType,
            parameterTypes,
            parameters,
          );

          parameterTypes = this.bind(bindings, parameterTypes);
          newExpression.setParameterTypes(parameterTypes);

          for (const [key, value] of bindings) {
            this.typeArgumentToTypeVisitor.init();
            acceptTypeArgument(value, this.typeArgumentToTypeVisitor);
            bindings.set(
              key,
              this.typeArgumentToTypeVisitor.getType() as TypeArgument,
            );
          }

          if (!partialBinding) {
            newExpression.setType(
              castObjectType(this.bind(bindings, newObjectType)),
            );
          }
        }
      }

      this.bindParameters(parameterTypes, parameters);
      newExpression.setBound(true);
    }
  }

  public visitCastExpression(expression: Expression): void {
    const castExpression = expression as CastExpression;
    const expectedType = requireReference(this.type);
    if (expectedType.isObjectType()) {
      const objectType = castObjectType(expectedType);
      const objectTypeArguments = objectType.getTypeArguments();
      if (
        objectTypeArguments !== null &&
        !javaEquals(
          objectTypeArguments as object,
          WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
        )
      ) {
        const expressionObjectType = castObjectType(castExpression.getType());
        if (
          requireReference(objectType.getInternalName()) ===
          requireReference(expressionObjectType).getInternalName()
        ) {
          const nestedType = requireReference(
            castExpression.getExpression(),
          ).getType();
          if (requireReference(nestedType).isObjectType()) {
            const nestedObjectType = castObjectType(nestedType);
            if (
              nestedObjectType.getTypeArguments() === null ||
              objectTypeArguments.isTypeArgumentAssignableFrom(
                this.contextualTypeBounds as Map<string, BaseType>,
                requireReference(nestedObjectType.getTypeArguments()),
              )
            ) {
              castExpression.setType(objectType);
            }
          } else if (nestedType.isGenericType()) {
            castExpression.setType(objectType);
          }
        }
      }
    }

    this.type = castExpression.getType();
    acceptExpression(castExpression.getExpression(), this);
  }

  public visitTernaryOperatorExpression(expression: Expression): void {
    const ternaryExpression = expression as TernaryOperatorExpression;
    const type = this.type as Type;
    ternaryExpression.setType(type);
    acceptExpression(ternaryExpression.getTrueExpression(), this);
    this.type = type;
    acceptExpression(ternaryExpression.getFalseExpression(), this);
  }

  public visitBinaryOperatorExpression(expression: Expression): void {
    const binaryExpression = expression as BinaryOperatorExpression;
    if (
      binaryExpression.getType() === ObjectType.TYPE_STRING &&
      binaryExpression.getOperator() === "+"
    ) {
      this.type = ObjectType.TYPE_OBJECT;
    }
    const type = this.type;
    acceptExpression(binaryExpression.getLeftExpression(), this);
    this.type = type;
    acceptExpression(binaryExpression.getRightExpression(), this);
  }

  public visitArrayExpression(_expression: ArrayExpression): void {}
  public visitBooleanExpression(_expression: BooleanExpression): void {}
  public visitCommentExpression(_expression: CommentExpression): void {}
  public visitConstructorInvocationExpression(
    _expression: ConstructorInvocationExpression,
  ): void {}
  public visitConstructorReferenceExpression(
    _expression: ConstructorReferenceExpression,
  ): void {}
  public visitDoubleConstantExpression(
    _expression: DoubleConstantExpression,
  ): void {}
  public visitEnumConstantReferenceExpression(
    _expression: EnumConstantReferenceExpression,
  ): void {}
  public visitExpressions(_expression: Expressions): void {}
  public visitFieldReferenceExpression(
    _expression: FieldReferenceExpression,
  ): void {}
  public visitFloatConstantExpression(_expression: FloatConstantExpression): void {}
  public visitIntegerConstantExpression(
    _expression: IntegerConstantExpression,
  ): void {}
  public visitInstanceOfExpression(_expression: InstanceOfExpression): void {}
  public visitLambdaFormalParametersExpression(
    _expression: LambdaFormalParametersExpression,
  ): void {}
  public visitLambdaIdentifiersExpression(
    _expression: LambdaIdentifiersExpression,
  ): void {}
  public visitLengthExpression(_expression: LengthExpression): void {}
  public visitLongConstantExpression(_expression: LongConstantExpression): void {}
  public visitMethodReferenceExpression(
    _expression: MethodReferenceExpression,
  ): void {}
  public visitNewArray(_expression: NewArray): void {}
  public visitNewInitializedArray(_expression: NewInitializedArray): void {}
  public visitNoExpression(_expression: NoExpression): void {}
  public visitNullExpression(_expression: NullExpression): void {}
  public visitObjectTypeReferenceExpression(
    _expression: ObjectTypeReferenceExpression,
  ): void {}
  public visitParenthesesExpression(_expression: ParenthesesExpression): void {}
  public visitPostOperatorExpression(_expression: PostOperatorExpression): void {}
  public visitPreOperatorExpression(_expression: PreOperatorExpression): void {}
  public visitStringConstantExpression(
    _expression: StringConstantExpression,
  ): void {}
  public visitSuperConstructorInvocationExpression(
    _expression: SuperConstructorInvocationExpression,
  ): void {}
  public visitSuperExpression(_expression: SuperExpression): void {}
  public visitThisExpression(_expression: ThisExpression): void {}
  public visitTypeReferenceDotClassExpression(
    _expression: TypeReferenceDotClassExpression,
  ): void {}
}
