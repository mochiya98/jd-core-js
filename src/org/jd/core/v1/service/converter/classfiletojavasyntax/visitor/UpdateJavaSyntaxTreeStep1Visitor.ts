/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";
import { CreateInstructionsVisitor } from "./CreateInstructionsVisitor.ts";
import { InitInnerClassVisitor } from "./InitInnerClassVisitor.ts";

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

export class UpdateJavaSyntaxTreeStep1Visitor extends AbstractJavaSyntaxVisitor {
  protected createInstructionsVisitor: CreateInstructionsVisitor;
  protected initInnerClassStep1Visitor: InitInnerClassVisitor;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.createInstructionsVisitor = new CreateInstructionsVisitor(typeMaker);
    this.initInnerClassStep1Visitor = new InitInnerClassVisitor();
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireValue(
      castClassFileBodyDeclaration(declaration),
    );
    const innerTypeDeclarations = bodyDeclaration.getInnerTypeDeclarations();

    if (innerTypeDeclarations !== null) {
      this.acceptListDeclaration(innerTypeDeclarations);
    }

    this.createInstructionsVisitor.visitBodyDeclaration(declaration);
    this.initInnerClassStep1Visitor.visitBodyDeclaration(declaration);
  }
}
