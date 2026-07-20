/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Declaration } from "./Declaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";

export abstract class AbstractNopDeclarationVisitor<
  AnnotationDeclarationValue extends Declaration = Declaration,
  ArrayVariableInitializerValue extends Declaration = Declaration,
  BodyDeclarationValue extends Declaration = Declaration,
  ClassDeclarationValue extends Declaration = Declaration,
  ConstructorDeclarationValue extends Declaration = Declaration,
  EnumDeclarationValue extends Declaration = Declaration,
  EnumDeclarationConstantValue extends Declaration = Declaration,
  ExpressionVariableInitializerValue extends Declaration = Declaration,
  FieldDeclarationValue extends Declaration = Declaration,
  FieldDeclaratorValue extends Declaration = Declaration,
  FieldDeclaratorsValue extends Declaration = Declaration,
  FormalParameterValue extends Declaration = Declaration,
  FormalParametersValue extends Declaration = Declaration,
  InstanceInitializerDeclarationValue extends Declaration = Declaration,
  InterfaceDeclarationValue extends Declaration = Declaration,
  LocalVariableDeclarationValue extends Declaration = Declaration,
  LocalVariableDeclaratorValue extends Declaration = Declaration,
  LocalVariableDeclaratorsValue extends Declaration = Declaration,
  MethodDeclarationValue extends Declaration = Declaration,
  MemberDeclarationsValue extends Declaration = Declaration,
  ModuleDeclarationValue extends Declaration = Declaration,
  StaticInitializerDeclarationValue extends Declaration = Declaration,
  TypeDeclarationsValue extends Declaration = Declaration,
> implements
    DeclarationVisitor<
      AnnotationDeclarationValue,
      ArrayVariableInitializerValue,
      BodyDeclarationValue,
      ClassDeclarationValue,
      ConstructorDeclarationValue,
      EnumDeclarationValue,
      EnumDeclarationConstantValue,
      ExpressionVariableInitializerValue,
      FieldDeclarationValue,
      FieldDeclaratorValue,
      FieldDeclaratorsValue,
      FormalParameterValue,
      FormalParametersValue,
      InstanceInitializerDeclarationValue,
      InterfaceDeclarationValue,
      LocalVariableDeclarationValue,
      LocalVariableDeclaratorValue,
      LocalVariableDeclaratorsValue,
      MethodDeclarationValue,
      MemberDeclarationsValue,
      ModuleDeclarationValue,
      StaticInitializerDeclarationValue,
      TypeDeclarationsValue
    >
{
  public visitAnnotationDeclaration(
    _declaration: AnnotationDeclarationValue,
  ): void {}

  public visitArrayVariableInitializer(
    _declaration: ArrayVariableInitializerValue,
  ): void {}

  public visitBodyDeclaration(_declaration: BodyDeclarationValue): void {}

  public visitClassDeclaration(_declaration: ClassDeclarationValue): void {}

  public visitConstructorDeclaration(
    _declaration: ConstructorDeclarationValue,
  ): void {}

  public visitEnumDeclaration(_declaration: EnumDeclarationValue): void {}

  public visitEnumDeclarationConstant(
    _declaration: EnumDeclarationConstantValue,
  ): void {}

  public visitExpressionVariableInitializer(
    _declaration: ExpressionVariableInitializerValue,
  ): void {}

  public visitFieldDeclaration(_declaration: FieldDeclarationValue): void {}

  public visitFieldDeclarator(_declaration: FieldDeclaratorValue): void {}

  public visitFieldDeclarators(_declarations: FieldDeclaratorsValue): void {}

  public visitFormalParameter(_declaration: FormalParameterValue): void {}

  public visitFormalParameters(_declarations: FormalParametersValue): void {}

  public visitInstanceInitializerDeclaration(
    _declaration: InstanceInitializerDeclarationValue,
  ): void {}

  public visitInterfaceDeclaration(
    _declaration: InterfaceDeclarationValue,
  ): void {}

  public visitLocalVariableDeclaration(
    _declaration: LocalVariableDeclarationValue,
  ): void {}

  public visitLocalVariableDeclarator(
    _declarator: LocalVariableDeclaratorValue,
  ): void {}

  public visitLocalVariableDeclarators(
    _declarators: LocalVariableDeclaratorsValue,
  ): void {}

  public visitMethodDeclaration(_declaration: MethodDeclarationValue): void {}

  public visitMemberDeclarations(
    _declarations: MemberDeclarationsValue,
  ): void {}

  public visitModuleDeclaration(_declaration: ModuleDeclarationValue): void {}

  public visitStaticInitializerDeclaration(
    _declaration: StaticInitializerDeclarationValue,
  ): void {}

  public visitTypeDeclarations(_declarations: TypeDeclarationsValue): void {}
}
