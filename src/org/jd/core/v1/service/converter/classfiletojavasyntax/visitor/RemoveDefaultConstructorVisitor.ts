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
import {
  DeclarationFlag,
} from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";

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

function castClassFileConstructorDeclaration(
  declaration: ConstructorDeclaration | null | undefined,
): ClassFileConstructorDeclaration | null | undefined {
  if (
    declaration !== null &&
    declaration !== undefined &&
    !(declaration instanceof ClassFileConstructorDeclaration)
  ) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function castStatements(value: unknown): Statements | null | undefined {
  if (
    value !== null &&
    value !== undefined &&
    !(value instanceof Statements)
  ) {
    throw javaError("ClassCastException");
  }

  return value as Statements | null | undefined;
}

export class RemoveDefaultConstructorVisitor extends AbstractJavaSyntaxVisitor {
  protected constructorCounter = 0;
  protected constructorDeclaration: ClassFileConstructorDeclaration | null = null;

  public override visitAnnotationDeclaration(
    declaration: AnnotationDeclaration,
  ): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireValue(
      castClassFileBodyDeclaration(declaration),
    );
    const methods = bodyDeclaration.getMethodDeclarations();

    this.constructorDeclaration = null;
    this.constructorCounter = 0;
    this.safeAcceptListDeclaration(methods);

    if (
      this.constructorCounter === 1 &&
      this.constructorDeclaration !== null
    ) {
      requireValue(methods).removeElement(this.constructorDeclaration);
    }
  }

  public override visitFieldDeclaration(_declaration: FieldDeclaration): void {}

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    const constructorDeclaration = requireValue(declaration);

    if (
      (constructorDeclaration.getFlags() & DeclarationFlag.ABSTRACT) ===
      0
    ) {
      const classFileConstructor = requireValue(
        castClassFileConstructorDeclaration(constructorDeclaration),
      );
      const baseStatements = classFileConstructor.getStatements();

      if (
        baseStatements !== null &&
        baseStatements !== undefined &&
        baseStatements.isStatements()
      ) {
        const statements = requireValue(castStatements(baseStatements));
        const iterator = statements.iterator();

        while (iterator.hasNext()) {
          const expression = requireValue(iterator.next()).getExpression();
          const nonNullExpression = requireValue(expression);

          if (nonNullExpression.isSuperConstructorInvocationExpression()) {
            if (
              (constructorDeclaration.getFlags() &
                DeclarationFlag.ANONYMOUS) ===
              0
            ) {
              const parameters = nonNullExpression.getParameters();

              if (parameters === null || parameters.size() === 0) {
                iterator.remove();
                break;
              }
            } else {
              iterator.remove();
              break;
            }
          }
        }

        if (statements.isEmpty()) {
          const formalParameters = classFileConstructor.getFormalParameters();

          if (
            formalParameters === null ||
            formalParameters.size() === 0
          ) {
            this.constructorDeclaration = classFileConstructor;
          }
        }
      }

      this.constructorCounter = (this.constructorCounter + 1) | 0;
    }
  }

  public override visitMethodDeclaration(_declaration: MethodDeclaration): void {}

  public override visitStaticInitializerDeclaration(
    _declaration: StaticInitializerDeclaration,
  ): void {}

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(
    declaration: InterfaceDeclaration,
  ): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }
}
