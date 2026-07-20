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
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";
import { UpdateBridgeMethodTypeVisitor } from "./UpdateBridgeMethodTypeVisitor.ts";
import { UpdateOuterFieldTypeVisitor } from "./UpdateOuterFieldTypeVisitor.ts";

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

export class UpdateJavaSyntaxTreeStep0Visitor extends AbstractJavaSyntaxVisitor {
  protected updateOuterFieldTypeVisitor: UpdateOuterFieldTypeVisitor;
  protected updateBridgeMethodTypeVisitor: UpdateBridgeMethodTypeVisitor;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.updateOuterFieldTypeVisitor = new UpdateOuterFieldTypeVisitor(typeMaker);
    this.updateBridgeMethodTypeVisitor = new UpdateBridgeMethodTypeVisitor(typeMaker);
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireValue(
      castClassFileBodyDeclaration(declaration),
    );
    const genericTypesSupported =
      bodyDeclaration.getClassFile().getMajorVersion() >= 49;

    if (genericTypesSupported) {
      this.updateOuterFieldTypeVisitor.safeAcceptListDeclaration(
        bodyDeclaration.getInnerTypeDeclarations(),
      );
      this.updateBridgeMethodTypeVisitor.visitBodyDeclaration(declaration);
    }
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(
    declaration: InterfaceDeclaration,
  ): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitAnnotationDeclaration(
    _declaration: AnnotationDeclaration,
  ): void {}

  public override visitEnumDeclaration(_declaration: EnumDeclaration): void {}
}
