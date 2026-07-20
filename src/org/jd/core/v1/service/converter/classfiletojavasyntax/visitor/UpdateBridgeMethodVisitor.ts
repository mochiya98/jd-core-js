/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { AnnotationDeclaration } from "../../../../model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ClassDeclaration } from "../../../../model/javasyntax/declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../../../model/javasyntax/expression/Expressions.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { PostOperatorExpression } from "../../../../model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../../../model/javasyntax/expression/PreOperatorExpression.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileMethodDeclaration } from "../model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileMethodInvocationExpression } from "../model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";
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

function castClassFileMethodDeclaration(
  declaration: MethodDeclaration | null | undefined,
): ClassFileMethodDeclaration | null | undefined {
  if (
    declaration !== null &&
    declaration !== undefined &&
    !(declaration instanceof ClassFileMethodDeclaration)
  ) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function castClassFileMethodInvocationExpression(
  expression: Expression | null | undefined,
): ClassFileMethodInvocationExpression | null | undefined {
  if (
    expression !== null &&
    expression !== undefined &&
    !(expression instanceof ClassFileMethodInvocationExpression)
  ) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function castFieldReferenceExpression(
  expression: Expression | null | undefined,
): FieldReferenceExpression | null | undefined {
  if (
    expression !== null &&
    expression !== undefined &&
    !(expression instanceof FieldReferenceExpression)
  ) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function castObjectTypeReferenceExpression(
  expression: Expression | null | undefined,
): ObjectTypeReferenceExpression | null | undefined {
  if (
    expression !== null &&
    expression !== undefined &&
    !(expression instanceof ObjectTypeReferenceExpression)
  ) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function castLocalVariableReferenceExpression(
  expression: BaseExpression | null | undefined,
): ClassFileLocalVariableReferenceExpression | null | undefined {
  if (
    expression !== null &&
    expression !== undefined &&
    !(expression instanceof ClassFileLocalVariableReferenceExpression)
  ) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function javaEquals(left: object, right: unknown): boolean {
  if (left === right) {
    return true;
  }

  const equals = (left as { equals?: (other: unknown) => boolean }).equals;
  return typeof equals === "function" && equals.call(left, right);
}

export class UpdateBridgeMethodVisitor extends AbstractUpdateExpressionVisitor {
  protected readonly bridgeMethodDeclarations = new Map<
    string,
    Map<string, ClassFileMethodDeclaration>
  >();
  protected readonly bodyDeclarationsVisitor: BodyDeclarationsVisitor;
  protected readonly typeMaker: TypeMaker;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.typeMaker = typeMaker;
    this.bodyDeclarationsVisitor = new BodyDeclarationsVisitor(
      this.bridgeMethodDeclarations,
    );
  }

  public init(bodyDeclaration: ClassFileBodyDeclaration): boolean {
    this.bridgeMethodDeclarations.clear();
    this.bodyDeclarationsVisitor.visitBodyDeclaration(bodyDeclaration);
    return this.bridgeMethodDeclarations.size !== 0;
  }

  public override visitMethodInvocationExpression(
    expression: MethodInvocationExpression,
  ): void {
    expression.setExpression(this.updateExpression(expression.getExpression()));

    if (expression.getParameters() !== null) {
      expression.setParameters(this.updateBaseExpression(expression.getParameters()));
      requireValue(expression.getParameters()).accept(this);
    }

    requireValue(expression.getExpression()).accept(this);
  }

  protected override updateExpression(expression: Expression): Expression {
    if (!requireValue(expression).isMethodInvocationExpression()) {
      return expression;
    }

    const invocation = requireValue(
      castClassFileMethodInvocationExpression(expression),
    );
    const receiver = requireValue(invocation.getExpression());
    const receiverType = requireValue(receiver.getType());
    const declarations = this.bridgeMethodDeclarations.get(
      receiverType.getDescriptor(),
    );

    if (declarations === undefined) {
      return expression;
    }

    const bridgeMethodDeclaration = declarations.get(
      `${String(invocation.getName())}${String(invocation.getDescriptor())}`,
    );

    if (bridgeMethodDeclaration === undefined) {
      return expression;
    }

    const statement = requireValue(
      requireValue(bridgeMethodDeclaration.getStatements()).getFirst(),
    );
    let bridgeExpression: Expression;

    if (statement.isReturnExpressionStatement()) {
      bridgeExpression = requireValue(statement.getExpression());
    } else if (statement.isExpressionStatement()) {
      bridgeExpression = requireValue(statement.getExpression());
    } else {
      return expression;
    }

    const parameterTypes = bridgeMethodDeclaration.getParameterTypes();
    const parameterTypesCount = parameterTypes === null ? 0 : parameterTypes.size();

    if (bridgeExpression.isFieldReferenceExpression()) {
      const field = UpdateBridgeMethodVisitor.getFieldReferenceExpression(
        bridgeExpression,
      );
      const fieldReceiver =
        parameterTypesCount === 0
          ? field.getExpression()
          : requireValue(invocation.getParameters()).getFirst();

      return new FieldReferenceExpression(
        invocation.getLineNumber(),
        field.getType(),
        fieldReceiver,
        field.getInternalTypeName(),
        field.getName(),
        field.getDescriptor(),
      );
    }

    if (bridgeExpression.isMethodInvocationExpression()) {
      const targetInvocation = bridgeExpression as MethodInvocationExpression;
      const methodTypes = requireValue(this.typeMaker).makeMethodTypes(
        targetInvocation.getInternalTypeName(),
        targetInvocation.getName(),
        targetInvocation.getDescriptor(),
      );

      if (methodTypes !== null) {
        if (requireValue(targetInvocation.getExpression()).isObjectTypeReferenceExpression()) {
          return new ClassFileMethodInvocationExpression(
            invocation.getLineNumber(),
            null,
            methodTypes.returnedType as Type,
            targetInvocation.getExpression(),
            targetInvocation.getInternalTypeName(),
            targetInvocation.getName(),
            targetInvocation.getDescriptor(),
            methodTypes.parameterTypes,
            invocation.getParameters(),
          );
        }

        const parameters = requireValue(invocation.getParameters());
        let newParameters: BaseExpression | null = null;

        switch (parameters.size()) {
          case 0:
          case 1:
            break;
          case 2:
            newParameters = parameters.getList().get(1);
            break;
          default:
            newParameters = new Expressions(
              parameters.getList().toArray().slice(1),
            );
            break;
        }

        return new ClassFileMethodInvocationExpression(
          invocation.getLineNumber(),
          null,
          methodTypes.returnedType as Type,
          parameters.getFirst(),
          targetInvocation.getInternalTypeName(),
          targetInvocation.getName(),
          targetInvocation.getDescriptor(),
          methodTypes.parameterTypes,
          newParameters,
        );
      }
    } else if (bridgeExpression.isBinaryOperatorExpression()) {
      const field = UpdateBridgeMethodVisitor.getFieldReferenceExpression(
        bridgeExpression.getLeftExpression(),
      );

      if (parameterTypesCount === 1) {
        return new BinaryOperatorExpression(
          invocation.getLineNumber(),
          invocation.getType(),
          new FieldReferenceExpression(
            field.getType(),
            field.getExpression(),
            field.getInternalTypeName(),
            field.getName(),
            field.getDescriptor(),
          ),
          bridgeExpression.getOperator(),
          requireValue(invocation.getParameters()).getFirst(),
          bridgeExpression.getPriority(),
        );
      }

      if (parameterTypesCount === 2) {
        const parameters = requireValue(invocation.getParameters()).getList();

        return new BinaryOperatorExpression(
          invocation.getLineNumber(),
          invocation.getType(),
          new FieldReferenceExpression(
            field.getType(),
            parameters.get(0),
            field.getInternalTypeName(),
            field.getName(),
            field.getDescriptor(),
          ),
          bridgeExpression.getOperator(),
          parameters.get(1),
          bridgeExpression.getPriority(),
        );
      }
    } else if (bridgeExpression.isPostOperatorExpression()) {
      const field = UpdateBridgeMethodVisitor.getFieldReferenceExpression(
        bridgeExpression.getExpression(),
      );
      const fieldReceiver =
        parameterTypesCount === 0
          ? field.getExpression()
          : requireValue(invocation.getParameters()).getFirst();

      return new PostOperatorExpression(
        invocation.getLineNumber(),
        new FieldReferenceExpression(
          field.getType(),
          fieldReceiver,
          field.getInternalTypeName(),
          field.getName(),
          field.getDescriptor(),
        ),
        bridgeExpression.getOperator(),
      );
    } else if (bridgeExpression.isPreOperatorExpression()) {
      const field = UpdateBridgeMethodVisitor.getFieldReferenceExpression(
        bridgeExpression.getExpression(),
      );
      const fieldReceiver =
        parameterTypesCount === 0
          ? field.getExpression()
          : requireValue(invocation.getParameters()).getFirst();

      return new PreOperatorExpression(
        invocation.getLineNumber(),
        bridgeExpression.getOperator(),
        new FieldReferenceExpression(
          field.getType(),
          fieldReceiver,
          field.getInternalTypeName(),
          field.getName(),
          field.getDescriptor(),
        ),
      );
    } else if (bridgeExpression.isIntegerConstantExpression()) {
      return bridgeExpression;
    }

    return expression;
  }

  protected static getFieldReferenceExpression(
    expression: Expression,
  ): FieldReferenceExpression {
    const field = requireValue(castFieldReferenceExpression(expression));
    const receiver = field.getExpression();

    if (
      receiver !== null &&
      receiver.isObjectTypeReferenceExpression()
    ) {
      requireValue(castObjectTypeReferenceExpression(receiver)).setExplicit(true);
    }

    return field;
  }
}

class BodyDeclarationsVisitor extends AbstractJavaSyntaxVisitor {
  private map: Map<string, ClassFileMethodDeclaration> | null = null;
  private readonly bridgeMethodDeclarations: Map<
    string,
    Map<string, ClassFileMethodDeclaration>
  >;

  public constructor(
    bridgeMethodDeclarations: Map<
      string,
      Map<string, ClassFileMethodDeclaration>
    >,
  ) {
    super();
    this.bridgeMethodDeclarations = bridgeMethodDeclarations;
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(
    _declaration: InterfaceDeclaration,
  ): void {}

  public override visitAnnotationDeclaration(
    _declaration: AnnotationDeclaration,
  ): void {}

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireValue(
      castClassFileBodyDeclaration(declaration),
    );
    const methodDeclarations = bodyDeclaration.getMethodDeclarations();

    if (methodDeclarations !== null && !methodDeclarations.isEmpty()) {
      const backup = this.map;
      this.map = new Map<string, ClassFileMethodDeclaration>();

      this.acceptListDeclaration(methodDeclarations);

      if (this.map.size !== 0) {
        this.bridgeMethodDeclarations.set(
          `L${String(bodyDeclaration.getInternalTypeName())};`,
          this.map,
        );
      }

      this.map = backup;
    }

    this.safeAcceptListDeclaration(bodyDeclaration.getInnerTypeDeclarations());
  }

  public override visitStaticInitializerDeclaration(
    _declaration: StaticInitializerDeclaration,
  ): void {}

  public override visitConstructorDeclaration(
    _declaration: ConstructorDeclaration,
  ): void {}

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    const methodDeclaration = requireValue(declaration);

    if ((methodDeclaration.getFlags() & DeclarationFlag.STATIC) === 0) {
      return;
    }

    const statements = methodDeclaration.getStatements();

    if (statements === null || statements.size() !== 1) {
      return;
    }

    const name = requireValue(methodDeclaration.getName());

    if (!name.startsWith("access$")) {
      return;
    }

    const bridgeMethodDeclaration = requireValue(
      castClassFileMethodDeclaration(methodDeclaration),
    );

    if (!this.checkBridgeMethodDeclaration(bridgeMethodDeclaration)) {
      return;
    }

    requireValue(this.map).set(
      `${name}${String(methodDeclaration.getDescriptor())}`,
      bridgeMethodDeclaration,
    );
  }

  private checkBridgeMethodDeclaration(
    bridgeMethodDeclaration: ClassFileMethodDeclaration,
  ): boolean {
    const statement = requireValue(
      requireValue(bridgeMethodDeclaration.getStatements()).getFirst(),
    );
    let expression: Expression;

    if (statement.isReturnExpressionStatement()) {
      expression = requireValue(statement.getExpression());
    } else if (statement.isExpressionStatement()) {
      expression = requireValue(statement.getExpression());
    } else {
      return false;
    }

    const parameterTypes = bridgeMethodDeclaration.getParameterTypes();
    const parameterTypesCount = parameterTypes === null ? 0 : parameterTypes.size();

    if (expression.isFieldReferenceExpression()) {
      const field = requireValue(castFieldReferenceExpression(expression));

      if (parameterTypesCount === 0) {
        return (
          field.getExpression() !== null &&
          requireValue(field.getExpression()).isObjectTypeReferenceExpression()
        );
      }

      if (parameterTypesCount === 1) {
        return (
          field.getExpression() === null ||
          this.checkLocalVariableReference(field.getExpression(), 0)
        );
      }
    } else if (expression.isMethodInvocationExpression()) {
      const invocation = expression as MethodInvocationExpression;
      const invocationExpression = requireValue(invocation.getExpression());

      if (invocationExpression.isObjectTypeReferenceExpression()) {
        const parameters = invocation.getParameters();

        if (parameters === null || parameters.size() === 0) {
          return true;
        }

        if (parameters.isList()) {
          let index = 0;

          for (const parameter of parameters) {
            if (!this.checkLocalVariableReference(parameter, index++)) {
              return false;
            }

            const type = requireValue(parameter.getType());
            if (
              javaEquals(type as object, PrimitiveType.TYPE_LONG) ||
              javaEquals(type as object, PrimitiveType.TYPE_DOUBLE)
            ) {
              index++;
            }
          }

          return true;
        }

        return this.checkLocalVariableReference(parameters, 0);
      }

      if (
        parameterTypesCount > 0 &&
        this.checkLocalVariableReference(invocationExpression, 0)
      ) {
        const parameters = invocation.getParameters();

        if (parameters === null || parameters.size() === 0) {
          return true;
        }

        if (parameters.isList()) {
          let index = 1;

          for (const parameter of parameters) {
            if (!this.checkLocalVariableReference(parameter, index++)) {
              return false;
            }

            const type = requireValue(parameter.getType());
            if (
              javaEquals(type as object, PrimitiveType.TYPE_LONG) ||
              javaEquals(type as object, PrimitiveType.TYPE_DOUBLE)
            ) {
              index++;
            }
          }

          return true;
        }

        return this.checkLocalVariableReference(parameters, 1);
      }
    } else if (expression.isBinaryOperatorExpression()) {
      const leftExpression = requireValue(expression.getLeftExpression());

      if (parameterTypesCount === 1) {
        if (
          leftExpression.isFieldReferenceExpression() &&
          this.checkLocalVariableReference(expression.getRightExpression(), 0)
        ) {
          const field = requireValue(
            castFieldReferenceExpression(leftExpression),
          );
          return requireValue(field.getExpression()).isObjectTypeReferenceExpression();
        }
      } else if (parameterTypesCount === 2) {
        if (
          leftExpression.isFieldReferenceExpression() &&
          this.checkLocalVariableReference(expression.getRightExpression(), 1)
        ) {
          const field = requireValue(
            castFieldReferenceExpression(leftExpression),
          );
          return this.checkLocalVariableReference(field.getExpression(), 0);
        }
      }
    } else if (expression.isPostOperatorExpression()) {
      expression = requireValue(expression.getExpression());

      if (expression.isFieldReferenceExpression()) {
        const fieldExpression = expression.getExpression();
        if (
          Number(parameterTypesCount) === 0 &&
          requireValue(fieldExpression).isObjectTypeReferenceExpression()
        ) {
          return true;
        }
        if (
          parameterTypesCount === 1 &&
          fieldExpression !== null &&
          this.checkLocalVariableReference(fieldExpression, 0)
        ) {
          return true;
        }
      }
    } else if (
      parameterTypesCount === 1 &&
      expression.isPreOperatorExpression()
    ) {
      expression = requireValue(expression.getExpression());

      if (expression.isFieldReferenceExpression()) {
        const fieldExpression = expression.getExpression();
        if (
          Number(parameterTypesCount) === 0 &&
          requireValue(fieldExpression).isObjectTypeReferenceExpression()
        ) {
          return true;
        }
        if (
          parameterTypesCount === 1 &&
          fieldExpression !== null &&
          this.checkLocalVariableReference(fieldExpression, 0)
        ) {
          return true;
        }
      }
    } else if (
      parameterTypesCount === 0 &&
      expression.isIntegerConstantExpression()
    ) {
      return true;
    }

    return false;
  }

  private checkLocalVariableReference(
    expression: BaseExpression,
    index: number,
  ): boolean {
    if (requireValue(expression).isLocalVariableReferenceExpression()) {
      const variable = requireValue(
        castLocalVariableReferenceExpression(expression),
      );
      return requireValue(variable.getLocalVariable()).getIndex() === index;
    }

    return false;
  }
}
