/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { FormalParameter } from "../../../../model/javasyntax/declaration/FormalParameter.ts";
import type { LocalVariableDeclaration } from "../../../../model/javasyntax/declaration/LocalVariableDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import type { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import type { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import type { InstanceOfExpression } from "../../../../model/javasyntax/expression/InstanceOfExpression.ts";
import type { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import type { MethodReferenceExpression } from "../../../../model/javasyntax/expression/MethodReferenceExpression.ts";
import type { NewArray } from "../../../../model/javasyntax/expression/NewArray.ts";
import type { NewExpression } from "../../../../model/javasyntax/expression/NewExpression.ts";
import type { NewInitializedArray } from "../../../../model/javasyntax/expression/NewInitializedArray.ts";
import type { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import type { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import type { ThisExpression } from "../../../../model/javasyntax/expression/ThisExpression.ts";
import type { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import type { ForEachStatement } from "../../../../model/javasyntax/statement/ForEachStatement.ts";
import type {
  SwitchStatementLabelBlock,
  SwitchStatementMultiLabelsBlock,
} from "../../../../model/javasyntax/statement/SwitchStatement.ts";
import type {
  TryStatementCatchClause,
  TryStatementResource,
} from "../../../../model/javasyntax/statement/TryStatement.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";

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

function castReferenceExpression(
  expression: LocalVariableReferenceExpression | null | undefined,
): ClassFileLocalVariableReferenceExpression | null | undefined {
  if (expression === null || expression === undefined) {
    return expression;
  }

  if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }

  return expression;
}

export class DeclaredSyntheticLocalVariableVisitor extends AbstractJavaSyntaxVisitor {
  protected localVariableReferenceExpressions =
    new DefaultList<LocalVariableReferenceExpression>();

  public init(): void {
    this.localVariableReferenceExpressions.clear();
  }

  public override visitFieldDeclaration(declaration: FieldDeclaration): void {
    this.safeAccept(declaration.getAnnotationReferences());
    requireValue(declaration.getFieldDeclarators()).accept(this);
  }

  public override visitFormalParameter(declaration: FormalParameter): void {
    this.safeAccept(declaration.getAnnotationReferences());
  }

  public override visitLocalVariableDeclaration(
    declaration: LocalVariableDeclaration,
  ): void {
    requireValue(declaration.getLocalVariableDeclarators()).accept(this);
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    this.safeAccept(declaration.getAnnotationReferences());
    this.safeAccept(declaration.getFormalParameters());
    this.safeAccept(declaration.getStatements());
  }

  public override visitArrayExpression(expression: ArrayExpression): void {
    requireValue(expression.getExpression()).accept(this);
    requireValue(expression.getIndex()).accept(this);
  }

  public override visitCastExpression(expression: CastExpression): void {
    requireValue(expression.getExpression()).accept(this);
  }

  public override visitFieldReferenceExpression(
    expression: FieldReferenceExpression,
  ): void {
    this.safeAccept(expression.getExpression());
  }

  public override visitInstanceOfExpression(expression: InstanceOfExpression): void {
    requireValue(expression.getExpression()).accept(this);
  }

  public override visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpression,
  ): void {
    const referenceExpression = requireValue(castReferenceExpression(expression));
    const localVariable = referenceExpression.getLocalVariable() as
      | AbstractLocalVariable
      | null;

    this.localVariableReferenceExpressions.add(expression);

    const requiredLocalVariable = requireValue(localVariable);
    let containsAll = true;
    for (const reference of requireValue(requiredLocalVariable.getReferences())) {
      if (
        !this.localVariableReferenceExpressions.contains(
          reference as unknown as LocalVariableReferenceExpression,
        )
      ) {
        containsAll = false;
        break;
      }
    }

    if (containsAll) {
      requiredLocalVariable.setDeclared(true);
    }
  }

  public override visitMethodReferenceExpression(
    expression: MethodReferenceExpression,
  ): void {
    requireValue(expression.getExpression()).accept(this);
  }

  public override visitNewArray(expression: NewArray): void {
    this.safeAccept(expression.getDimensionExpressionList());
  }

  public override visitNewExpression(expression: NewExpression): void {
    this.safeAccept(expression.getParameters());
    this.safeAccept(expression.getBodyDeclaration());
  }

  public override visitNewInitializedArray(
    expression: NewInitializedArray,
  ): void {
    this.safeAcceptListDeclaration(expression.getArrayInitializer());
  }

  public override visitForEachStatement(statement: ForEachStatement): void {
    requireValue(statement.getExpression()).accept(this);
    this.safeAccept(statement.getStatements());
  }

  public override visitSwitchStatementLabelBlock(
    statement: SwitchStatementLabelBlock,
  ): void {
    requireValue(statement.getStatements()).accept(this);
  }

  public override visitSwitchStatementMultiLabelsBlock(
    statement: SwitchStatementMultiLabelsBlock,
  ): void {
    requireValue(statement.getStatements()).accept(this);
  }

  public override visitTryStatementCatchClause(
    statement: TryStatementCatchClause,
  ): void {
    this.safeAccept(statement.getStatements());
  }

  public override visitTryStatementResource(statement: TryStatementResource): void {
    requireValue(statement.getExpression()).accept(this);
  }

  public override visitConstructorReferenceExpression(
    _expression: ConstructorReferenceExpression,
  ): void {}

  public override visitDoubleConstantExpression(
    _expression: DoubleConstantExpression,
  ): void {}

  public override visitFloatConstantExpression(
    _expression: FloatConstantExpression,
  ): void {}

  public override visitIntegerConstantExpression(
    _expression: IntegerConstantExpression,
  ): void {}

  public override visitLongConstantExpression(
    _expression: LongConstantExpression,
  ): void {}

  public override visitNullExpression(_expression: NullExpression): void {}

  public override visitObjectTypeReferenceExpression(
    _expression: ObjectTypeReferenceExpression,
  ): void {}

  public override visitThisExpression(_expression: ThisExpression): void {}

  public override visitTypeReferenceDotClassExpression(
    _expression: TypeReferenceDotClassExpression,
  ): void {}
}
