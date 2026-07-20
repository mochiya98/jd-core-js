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
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type {
  EnumDeclaration,
  EnumDeclarationConstant,
} from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { TypeDeclaration } from "../../../../model/javasyntax/declaration/TypeDeclaration.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileEnumDeclaration } from "../model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";
import { AddCastExpressionVisitor } from "./AddCastExpressionVisitor.ts";
import { AggregateFieldsVisitor } from "./AggregateFieldsVisitor.ts";
import { AutoboxingVisitor } from "./AutoboxingVisitor.ts";
import { InitEnumVisitor } from "./InitEnumVisitor.ts";
import { UpdateNewExpressionVisitor } from "./InitInnerClassVisitor.ts";
import { InitInstanceFieldVisitor } from "./InitInstanceFieldVisitor.ts";
import { InitStaticFieldVisitor } from "./InitStaticFieldVisitor.ts";
import { RemoveDefaultConstructorVisitor } from "./RemoveDefaultConstructorVisitor.ts";
import { SortMembersVisitor } from "./SortMembersVisitor.ts";
import { UpdateBridgeMethodVisitor } from "./UpdateBridgeMethodVisitor.ts";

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

function castClassFileEnumDeclaration(
  declaration: EnumDeclaration | null | undefined,
): ClassFileEnumDeclaration | null | undefined {
  if (
    declaration !== null &&
    declaration !== undefined &&
    !(declaration instanceof ClassFileEnumDeclaration)
  ) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

export class UpdateJavaSyntaxTreeStep2Visitor extends AbstractJavaSyntaxVisitor {
  protected static readonly AGGREGATE_FIELDS_VISITOR =
    new AggregateFieldsVisitor();
  protected static readonly SORT_MEMBERS_VISITOR = new SortMembersVisitor();
  protected static readonly AUTOBOXING_VISITOR = new AutoboxingVisitor();

  protected initStaticFieldVisitor = new InitStaticFieldVisitor();
  protected initInstanceFieldVisitor = new InitInstanceFieldVisitor();
  protected initEnumVisitor = new InitEnumVisitor();
  protected removeDefaultConstructorVisitor =
    new RemoveDefaultConstructorVisitor();

  protected replaceBridgeMethodVisitor: UpdateBridgeMethodVisitor;
  protected initInnerClassStep2Visitor: UpdateNewExpressionVisitor;
  protected addCastExpressionVisitor: AddCastExpressionVisitor;

  protected typeDeclaration: TypeDeclaration | null = null;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.replaceBridgeMethodVisitor = new UpdateBridgeMethodVisitor(typeMaker);
    this.initInnerClassStep2Visitor = new UpdateNewExpressionVisitor(typeMaker);
    this.addCastExpressionVisitor = new AddCastExpressionVisitor(typeMaker);
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireValue(
      castClassFileBodyDeclaration(declaration),
    );
    if (bodyDeclaration.getInnerTypeDeclarations() !== null) {
      const previousTypeDeclaration = this.typeDeclaration;
      this.acceptListDeclaration(
        requireValue(bodyDeclaration.getInnerTypeDeclarations()),
      );
      this.typeDeclaration = previousTypeDeclaration;
    }

    this.initStaticFieldVisitor.setInternalTypeName(
      requireValue(this.typeDeclaration).getInternalTypeName(),
    );

    this.initInnerClassStep2Visitor.visitBodyDeclaration(declaration);
    this.initStaticFieldVisitor.visitBodyDeclaration(declaration);
    this.initInstanceFieldVisitor.visitBodyDeclaration(declaration);
    this.removeDefaultConstructorVisitor.visitBodyDeclaration(declaration);
    UpdateJavaSyntaxTreeStep2Visitor.AGGREGATE_FIELDS_VISITOR.visitBodyDeclaration(
      declaration,
    );
    UpdateJavaSyntaxTreeStep2Visitor.SORT_MEMBERS_VISITOR.visitBodyDeclaration(
      declaration,
    );

    if (bodyDeclaration.getOuterBodyDeclaration() === null) {
      if (
        bodyDeclaration.getInnerTypeDeclarations() !== null &&
        this.replaceBridgeMethodVisitor.init(bodyDeclaration)
      ) {
        this.replaceBridgeMethodVisitor.visitBodyDeclaration(bodyDeclaration);
      }

      this.addCastExpressionVisitor.visitBodyDeclaration(declaration);
      UpdateJavaSyntaxTreeStep2Visitor.AUTOBOXING_VISITOR.visitBodyDeclaration(
        declaration,
      );
    }
  }

  public override visitAnnotationDeclaration(
    declaration: AnnotationDeclaration,
  ): void {
    this.typeDeclaration = declaration;
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.typeDeclaration = declaration;
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(
    declaration: InterfaceDeclaration,
  ): void {
    this.typeDeclaration = declaration;
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.typeDeclaration = declaration;

    const classFileEnumDeclaration = requireValue(
      castClassFileEnumDeclaration(declaration),
    );
    classFileEnumDeclaration.setFlags(
      classFileEnumDeclaration.getFlags() &
        ~(
          DeclarationFlag.STATIC |
          DeclarationFlag.FINAL |
          DeclarationFlag.ABSTRACT
        ),
    );

    requireValue(classFileEnumDeclaration.getBodyDeclaration()).accept(this);
    this.initEnumVisitor.visitBodyDeclaration(
      requireValue(classFileEnumDeclaration.getBodyDeclaration()),
    );
    classFileEnumDeclaration.setConstants(
      this.initEnumVisitor.getConstants() as unknown as Array<
        EnumDeclarationConstant | null
      >,
    );
  }
}
