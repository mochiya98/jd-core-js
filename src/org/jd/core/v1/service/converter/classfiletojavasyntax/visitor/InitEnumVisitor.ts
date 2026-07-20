/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import { FormalParameters } from "../../../../model/javasyntax/declaration/FormalParameters.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../../../model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import type { NewExpression } from "../../../../model/javasyntax/expression/NewExpression.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import {
  ClassFileEnumDeclarationClassFileConstant,
} from "../model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import { ClassFileFieldDeclaration } from "../model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileMethodDeclaration } from "../model/javasyntax/declaration/ClassFileMethodDeclaration.ts";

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

function javaStringEquals(
  receiver: string | null | undefined,
  other: string | null | undefined,
): boolean {
  return requireValue(receiver) === other;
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

function castFormalParameters(value: unknown): FormalParameters | null | undefined {
  if (
    value !== null &&
    value !== undefined &&
    !(value instanceof FormalParameters)
  ) {
    throw javaError("ClassCastException");
  }

  return value as FormalParameters | null | undefined;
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

function castClassFileFieldDeclaration(
  declaration: FieldDeclaration | null | undefined,
): ClassFileFieldDeclaration | null | undefined {
  if (
    declaration !== null &&
    declaration !== undefined &&
    !(declaration instanceof ClassFileFieldDeclaration)
  ) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function castExpressions(value: unknown): Expressions | null | undefined {
  if (
    value !== null &&
    value !== undefined &&
    !(value instanceof Expressions)
  ) {
    throw javaError("ClassCastException");
  }

  return value as Expressions | null | undefined;
}

function castIntegerConstantExpression(
  expression: Expression | null | undefined,
): IntegerConstantExpression | null | undefined {
  if (
    expression !== null &&
    expression !== undefined &&
    !(expression instanceof IntegerConstantExpression)
  ) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function removeFirstTwo<E>(list: DefaultList<E>): void {
  if (list.size() < 2) {
    throw javaError("IndexOutOfBoundsException");
  }

  list.remove(0);
  list.remove(0);
}

export class InitEnumVisitor extends AbstractJavaSyntaxVisitor {
  protected bodyDeclaration: ClassFileBodyDeclaration | null = null;
  protected constantBodyDeclaration: BodyDeclaration | null = null;
  protected constants =
    new DefaultList<ClassFileEnumDeclarationClassFileConstant>();
  protected lineNumber = 0;
  protected index = 0;
  protected argumentsValue: BaseExpression | null = null;

  public getConstants(): DefaultList<ClassFileEnumDeclarationClassFileConstant> {
    if (!this.constants.isEmpty()) {
      this.constants.sort(
        (left, right) => (left.getIndex() - right.getIndex()) | 0,
      );
    }

    return new DefaultList<ClassFileEnumDeclarationClassFileConstant>(this.constants);
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const previousBodyDeclaration = this.bodyDeclaration;

    this.bodyDeclaration = castClassFileBodyDeclaration(declaration) ?? null;
    this.constants.clear();
    this.safeAcceptListDeclaration(
      requireValue(this.bodyDeclaration).getFieldDeclarations(),
    );
    this.safeAcceptListDeclaration(
      requireValue(this.bodyDeclaration).getMethodDeclarations(),
    );
    this.bodyDeclaration = previousBodyDeclaration;
  }

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    const constructorDeclaration = requireValue(declaration);

    if (
      (constructorDeclaration.getFlags() & DeclarationFlag.ANONYMOUS) !== 0
    ) {
      constructorDeclaration.setFlags(DeclarationFlag.SYNTHETIC);
    } else if (requireValue(constructorDeclaration.getStatements()).size() <= 1) {
      constructorDeclaration.setFlags(DeclarationFlag.SYNTHETIC);
    } else {
      const parameters = requireValue(
        castFormalParameters(constructorDeclaration.getFormalParameters()),
      );
      removeFirstTwo(parameters);
      requireValue(constructorDeclaration.getStatements()).getList().remove(0);
      constructorDeclaration.setFlags(0);
    }
  }

  public override visitStaticInitializerDeclaration(
    _declaration: StaticInitializerDeclaration,
  ): void {}

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    const methodDeclaration = requireValue(declaration);

    if (
      (methodDeclaration.getFlags() &
        (DeclarationFlag.STATIC | DeclarationFlag.PUBLIC)) !==
      0
    ) {
      const name = methodDeclaration.getName();

      if (
        javaStringEquals(name, "values") ||
        javaStringEquals(name, "valueOf")
      ) {
        const classFileMethodDeclaration = requireValue(
          castClassFileMethodDeclaration(methodDeclaration),
        );
        classFileMethodDeclaration.setFlags(
          classFileMethodDeclaration.getFlags() | DeclarationFlag.SYNTHETIC,
        );
      }
    }
  }

  public override visitFieldDeclaration(declaration: FieldDeclaration): void {
    const fieldDeclaration = requireValue(declaration);

    if ((fieldDeclaration.getFlags() & DeclarationFlag.ENUM) !== 0) {
      const classFileFieldDeclaration = requireValue(
        castClassFileFieldDeclaration(fieldDeclaration),
      );
      requireValue(classFileFieldDeclaration.getFieldDeclarators()).accept(this);
      classFileFieldDeclaration.setFlags(
        classFileFieldDeclaration.getFlags() | DeclarationFlag.SYNTHETIC,
      );
    }
  }

  public override visitFieldDeclarator(declaration: FieldDeclarator): void {
    const fieldDeclarator = requireValue(declaration);
    this.constantBodyDeclaration = null;
    this.safeAccept(fieldDeclarator.getVariableInitializer());
    this.constants.add(
      new ClassFileEnumDeclarationClassFileConstant(
        this.lineNumber,
        fieldDeclarator.getName(),
        this.index,
        this.argumentsValue,
        this.constantBodyDeclaration,
      ),
    );
  }

  public override visitNewExpression(expression: NewExpression): void {
    const newExpression = requireValue(expression);
    const parameters = requireValue(castExpressions(newExpression.getParameters()));
    let indexExpression = parameters.get(1);

    if (indexExpression.isCastExpression()) {
      indexExpression = indexExpression.getExpression();
    }

    const integerConstantExpression = requireValue(
      castIntegerConstantExpression(indexExpression),
    );

    this.lineNumber = newExpression.getLineNumber();
    this.index = integerConstantExpression.getIntegerValue();

    if (parameters.size() === 2) {
      this.argumentsValue = null;
    } else {
      removeFirstTwo(parameters);
      this.argumentsValue = parameters;
    }

    const enumInternalTypeName = requireValue(
      newExpression.getObjectType(),
    ).getInternalName();

    if (
      !javaStringEquals(
        enumInternalTypeName,
        requireValue(this.bodyDeclaration).getInternalTypeName(),
      )
    ) {
      const typeDeclaration = requireValue(
        this.bodyDeclaration,
      ).getInnerTypeDeclaration(enumInternalTypeName);

      if (typeDeclaration !== null) {
        this.constantBodyDeclaration = typeDeclaration.getBodyDeclaration();
      }
    }
  }
}
