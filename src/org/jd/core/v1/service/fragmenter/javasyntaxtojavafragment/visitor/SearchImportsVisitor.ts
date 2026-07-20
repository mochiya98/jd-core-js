/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Loader } from "../../../../api/loader/Loader.ts";
import { ImportsFragment } from "../../../../model/javafragment/ImportsFragment.ts";
import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { CompilationUnit } from "../../../../model/javasyntax/CompilationUnit.ts";
import type { AnnotationDeclaration } from "../../../../model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ClassDeclaration } from "../../../../model/javasyntax/declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { BooleanExpression } from "../../../../model/javasyntax/expression/BooleanExpression.ts";
import type { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import type { ConstructorInvocationExpression } from "../../../../model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import type { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import type { InstanceOfExpression } from "../../../../model/javasyntax/expression/InstanceOfExpression.ts";
import type { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import type { LambdaFormalParametersExpression } from "../../../../model/javasyntax/expression/LambdaFormalParametersExpression.ts";
import type { LambdaIdentifiersExpression } from "../../../../model/javasyntax/expression/LambdaIdentifiersExpression.ts";
import type { LengthExpression } from "../../../../model/javasyntax/expression/LengthExpression.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import type { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import type { MethodReferenceExpression } from "../../../../model/javasyntax/expression/MethodReferenceExpression.ts";
import type { NewArray } from "../../../../model/javasyntax/expression/NewArray.ts";
import type { NewExpression } from "../../../../model/javasyntax/expression/NewExpression.ts";
import type { NewInitializedArray } from "../../../../model/javasyntax/expression/NewInitializedArray.ts";
import type { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import type { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import type { ParenthesesExpression } from "../../../../model/javasyntax/expression/ParenthesesExpression.ts";
import type { PostOperatorExpression } from "../../../../model/javasyntax/expression/PostOperatorExpression.ts";
import type { PreOperatorExpression } from "../../../../model/javasyntax/expression/PreOperatorExpression.ts";
import type { StringConstantExpression } from "../../../../model/javasyntax/expression/StringConstantExpression.ts";
import type { SuperExpression } from "../../../../model/javasyntax/expression/SuperExpression.ts";
import type { TernaryOperatorExpression } from "../../../../model/javasyntax/expression/TernaryOperatorExpression.ts";
import type { ThisExpression } from "../../../../model/javasyntax/expression/ThisExpression.ts";
import type { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import type { AnnotationElementValue } from "../../../../model/javasyntax/reference/AnnotationElementValue.ts";
import type { AnnotationReference } from "../../../../model/javasyntax/reference/AnnotationReference.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";

function getTypeName(internalTypeName: string): string {
  let index = internalTypeName.lastIndexOf("$");

  if (index !== -1) {
    return internalTypeName.substring(index + 1);
  }

  index = internalTypeName.lastIndexOf("/");
  return index === -1 ? internalTypeName : internalTypeName.substring(index + 1);
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    const error = new Error();
    error.name = "NullPointerException";
    throw error;
  }

  return value;
}

class LocalTypeNamesVisitor extends AbstractJavaSyntaxVisitor {
  private readonly mainTypeNames: Set<string>;

  public constructor(mainTypeNames: Set<string>) {
    super();
    this.mainTypeNames = mainTypeNames;
  }

  public override visitAnnotationDeclaration(
    declaration: AnnotationDeclaration,
  ): void {
    this.mainTypeNames.add(
      getTypeName(requireJavaReference(declaration.getInternalTypeName())),
    );
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.mainTypeNames.add(
      getTypeName(requireJavaReference(declaration.getInternalTypeName())),
    );
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.mainTypeNames.add(
      getTypeName(requireJavaReference(declaration.getInternalTypeName())),
    );
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(
    declaration: InterfaceDeclaration,
  ): void {
    this.mainTypeNames.add(
      getTypeName(requireJavaReference(declaration.getInternalTypeName())),
    );
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitFieldDeclaration(_declaration: FieldDeclaration): void {}

  public override visitConstructorDeclaration(
    _declaration: ConstructorDeclaration,
  ): void {}

  public override visitMethodDeclaration(_declaration: MethodDeclaration): void {}
}

export class SearchImportsVisitor extends AbstractJavaSyntaxVisitor {
  protected loader: Loader;
  protected internalPackagePrefix: string;
  protected importsFragment = new ImportsFragment(0);
  protected maxLineNumber = 0;
  protected localTypeNames = new Set<string>();
  protected internalTypeNames = new Set<string>();
  protected importTypeNames = new Set<string>();

  public constructor(loader: Loader, mainInternalName: string) {
    super();
    this.loader = loader;
    const index = mainInternalName.lastIndexOf("/");
    this.internalPackagePrefix =
      index === -1 ? "" : mainInternalName.substring(0, index + 1);
  }

  public collectLocalTypeNames(compilationUnit: CompilationUnit): void {
    compilationUnit
      .getTypeDeclarations()
      .accept(new LocalTypeNamesVisitor(this.localTypeNames));
  }

  public collectObjectType(type: ObjectType): void {
    this.add(type);
  }

  public peekImportsFragment(): ImportsFragment {
    return this.importsFragment;
  }

  public getImportsFragment(): ImportsFragment {
    this.importsFragment.initLineCounts();
    return this.importsFragment;
  }

  public getMaxLineNumber(): number {
    return this.maxLineNumber;
  }

  public override visitCompilationUnit(compilationUnit: CompilationUnit): void {
    this.collectLocalTypeNames(compilationUnit);
    compilationUnit.getTypeDeclarations().accept(this);
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const internalTypeName = declaration.getInternalTypeName();

    if (!this.internalTypeNames.has(internalTypeName)) {
      this.internalTypeNames.add(internalTypeName);
      this.safeAccept(declaration.getMemberDeclarations());
    }
  }

  protected static getTypeName(internalTypeName: string): string {
    return getTypeName(internalTypeName);
  }

  public override visitAnnotationReference(reference: AnnotationReference): void {
    super.visitAnnotationReference(reference);
    this.add(requireJavaReference(reference.getType()));
  }

  public override visitAnnotationElementValue(
    reference: AnnotationElementValue,
  ): void {
    super.visitAnnotationElementValue(reference);
    this.add(requireJavaReference(reference.getType()));
  }

  public override visitObjectType(type: ObjectType): void {
    this.add(type);
    this.safeAccept(type.getTypeArguments());
  }

  public override visitArrayExpression(expression: ArrayExpression): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    expression.getExpression().accept(this);
    expression.getIndex().accept(this);
  }

  public override visitBinaryOperatorExpression(
    expression: BinaryOperatorExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitBinaryOperatorExpression(expression);
  }

  public override visitBooleanExpression(expression: BooleanExpression): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitBooleanExpression(expression);
  }

  public override visitCastExpression(expression: CastExpression): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitCastExpression(expression);
  }

  public override visitConstructorInvocationExpression(
    expression: ConstructorInvocationExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitConstructorInvocationExpression(expression);
  }

  public override visitConstructorReferenceExpression(
    expression: ConstructorReferenceExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitConstructorReferenceExpression(expression);
  }

  public override visitDoubleConstantExpression(
    expression: DoubleConstantExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
  }

  public override visitFieldReferenceExpression(
    expression: FieldReferenceExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    this.safeAccept(expression.getExpression());
  }

  public override visitFloatConstantExpression(
    expression: FloatConstantExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
  }

  public override visitIntegerConstantExpression(
    expression: IntegerConstantExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
  }

  public override visitInstanceOfExpression(expression: InstanceOfExpression): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitInstanceOfExpression(expression);
  }

  public override visitLambdaFormalParametersExpression(
    expression: LambdaFormalParametersExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitLambdaFormalParametersExpression(expression);
  }

  public override visitLambdaIdentifiersExpression(
    expression: LambdaIdentifiersExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitLambdaIdentifiersExpression(expression);
  }

  public override visitLengthExpression(expression: LengthExpression): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitLengthExpression(expression);
  }

  public override visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitLocalVariableReferenceExpression(expression);
  }

  public override visitLongConstantExpression(
    expression: LongConstantExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
  }

  public override visitMethodInvocationExpression(
    expression: MethodInvocationExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitMethodInvocationExpression(expression);
  }

  public override visitMethodReferenceExpression(
    expression: MethodReferenceExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    expression.getExpression().accept(this);
  }

  public override visitNewArray(expression: NewArray): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    this.safeAccept(expression.getDimensionExpressionList());
  }

  public override visitNewExpression(expression: NewExpression): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    const type: BaseType = expression.getType();
    type.acceptTypeVisitor(this);
    this.safeAccept(expression.getParameters());
    this.safeAccept(expression.getBodyDeclaration());
  }

  public override visitNewInitializedArray(
    expression: NewInitializedArray,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitNewInitializedArray(expression);
  }

  public override visitNullExpression(expression: NullExpression): void {
    this.updateMaxLineNumber(expression.getLineNumber());
  }

  public override visitObjectTypeReferenceExpression(
    expression: ObjectTypeReferenceExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitObjectTypeReferenceExpression(expression);
  }

  public override visitParenthesesExpression(
    expression: ParenthesesExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitParenthesesExpression(expression);
  }

  public override visitPostOperatorExpression(
    expression: PostOperatorExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitPostOperatorExpression(expression);
  }

  public override visitPreOperatorExpression(
    expression: PreOperatorExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitPreOperatorExpression(expression);
  }

  public override visitStringConstantExpression(
    expression: StringConstantExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitStringConstantExpression(expression);
  }

  public override visitSuperExpression(expression: SuperExpression): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitSuperExpression(expression);
  }

  public override visitTernaryOperatorExpression(
    expression: TernaryOperatorExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitTernaryOperatorExpression(expression);
  }

  public override visitThisExpression(expression: ThisExpression): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitThisExpression(expression);
  }

  public override visitTypeReferenceDotClassExpression(
    expression: TypeReferenceDotClassExpression,
  ): void {
    this.updateMaxLineNumber(expression.getLineNumber());
    super.visitTypeReferenceDotClassExpression(expression);
  }

  protected add(type: ObjectType): void {
    const descriptor = type.getDescriptor();

    if (descriptor.charAt(descriptor.length - 1) !== ";") {
      return;
    }

    const internalTypeName = type.getInternalName();

    if (this.importsFragment.incCounter(internalTypeName)) {
      return;
    }

    const typeName = SearchImportsVisitor.getTypeName(internalTypeName);

    if (this.importTypeNames.has(typeName)) {
      return;
    }

    if (internalTypeName.startsWith("java/lang/")) {
      if (internalTypeName.indexOf("/", 10) !== -1) {
        this.importsFragment.addImport(
          internalTypeName,
          type.getQualifiedName(),
        );
        this.importTypeNames.add(typeName);
      }
    } else if (internalTypeName.startsWith(this.internalPackagePrefix)) {
      if (
        internalTypeName.indexOf("/", this.internalPackagePrefix.length) !==
          -1 &&
        !this.localTypeNames.has(typeName)
      ) {
        this.importsFragment.addImport(
          internalTypeName,
          type.getQualifiedName(),
        );
        this.importTypeNames.add(typeName);
      }
    } else if (
      !this.localTypeNames.has(typeName) &&
      !this.loader.canLoad(this.internalPackagePrefix + typeName)
    ) {
      this.importsFragment.addImport(
        internalTypeName,
        type.getQualifiedName(),
      );
      this.importTypeNames.add(typeName);
    }
  }

  private updateMaxLineNumber(lineNumber: number): void {
    if (this.maxLineNumber < lineNumber) {
      this.maxLineNumber = lineNumber | 0;
    }
  }
}
