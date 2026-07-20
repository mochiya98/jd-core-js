/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { LocalVariableDeclaration } from "../../../../model/javasyntax/declaration/LocalVariableDeclaration.ts";
import type { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { BooleanExpression } from "../../../../model/javasyntax/expression/BooleanExpression.ts";
import type { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import type { ConstructorInvocationExpression } from "../../../../model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import type { EnumConstantReferenceExpression } from "../../../../model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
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
import type { SuperConstructorInvocationExpression } from "../../../../model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import type { SuperExpression } from "../../../../model/javasyntax/expression/SuperExpression.ts";
import type { TernaryOperatorExpression } from "../../../../model/javasyntax/expression/TernaryOperatorExpression.ts";
import type { ThisExpression } from "../../../../model/javasyntax/expression/ThisExpression.ts";
import type { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import type { AssertStatement } from "../../../../model/javasyntax/statement/AssertStatement.ts";
import type { DoWhileStatement } from "../../../../model/javasyntax/statement/DoWhileStatement.ts";
import type { ExpressionStatement } from "../../../../model/javasyntax/statement/ExpressionStatement.ts";
import type { ForEachStatement } from "../../../../model/javasyntax/statement/ForEachStatement.ts";
import type { ForStatement } from "../../../../model/javasyntax/statement/ForStatement.ts";
import type { IfElseStatement } from "../../../../model/javasyntax/statement/IfElseStatement.ts";
import type { IfStatement } from "../../../../model/javasyntax/statement/IfStatement.ts";
import type { LabelStatement } from "../../../../model/javasyntax/statement/LabelStatement.ts";
import type { LambdaExpressionStatement } from "../../../../model/javasyntax/statement/LambdaExpressionStatement.ts";
import type { LocalVariableDeclarationStatement } from "../../../../model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import type { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import type { SwitchStatement } from "../../../../model/javasyntax/statement/SwitchStatement.ts";
import type { SynchronizedStatement } from "../../../../model/javasyntax/statement/SynchronizedStatement.ts";
import type { ThrowStatement } from "../../../../model/javasyntax/statement/ThrowStatement.ts";
import type {
  TryStatement,
  TryStatementCatchClause,
} from "../../../../model/javasyntax/statement/TryStatement.ts";
import type { TypeDeclarationStatement } from "../../../../model/javasyntax/statement/TypeDeclarationStatement.ts";
import type { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";

interface IndexedList<E> extends Iterable<E> {
  size(): number;
  get(index: number): E;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    const error = new Error();
    error.name = "NullPointerException";
    throw error;
  }

  return value;
}

function indexedList<E>(list: Iterable<E> | null | undefined): IndexedList<E> {
  return requireJavaReference(list) as IndexedList<E>;
}

export class SingleLineStatementVisitor extends AbstractJavaSyntaxVisitor {
  protected minLineNumber = 0;
  protected maxLineNumber = 0;
  protected statementCount = 0;

  public init(): void {
    this.minLineNumber = -2;
    this.maxLineNumber = -1;
    this.statementCount = 0;
  }

  public isSingleLineStatement(): boolean {
    if (this.minLineNumber <= 0) {
      return this.statementCount <= 1;
    }

    return this.minLineNumber === this.maxLineNumber;
  }

  public override visitAssertStatement(statement: AssertStatement): void {
    requireJavaReference(statement.getCondition()).accept(this);
    this.safeAccept(statement.getMessage());
    this.minLineNumber = requireJavaReference(statement.getCondition()).getLineNumber();
    this.statementCount = 1;
  }

  public override visitDoWhileStatement(statement: DoWhileStatement): void {
    this.minLineNumber = requireJavaReference(statement.getCondition()).getLineNumber();
    this.safeAccept(statement.getStatements());
    requireJavaReference(statement.getCondition()).accept(this);
    this.statementCount = 2;
  }

  public override visitExpressionStatement(statement: ExpressionStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
    this.minLineNumber = requireJavaReference(statement.getExpression()).getLineNumber();
    this.statementCount = 1;
  }

  public override visitForEachStatement(statement: ForEachStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
    this.safeAccept(statement.getStatements());
    this.minLineNumber = requireJavaReference(statement.getExpression()).getLineNumber();
    this.statementCount = 2;
  }

  public override visitForStatement(statement: ForStatement): void {
    if (statement.getStatements() !== null) {
      requireJavaReference(statement.getStatements()).accept(this);
    } else if (statement.getUpdate() !== null) {
      requireJavaReference(statement.getUpdate()).accept(this);
    } else if (statement.getCondition() !== null) {
      requireJavaReference(statement.getCondition()).accept(this);
    } else if (statement.getInit() !== null) {
      requireJavaReference(statement.getInit()).accept(this);
    } else {
      this.maxLineNumber = 0;
    }

    if (statement.getCondition() !== null) {
      this.minLineNumber = requireJavaReference(statement.getCondition()).getLineNumber();
    } else if (statement.getCondition() !== null) {
      this.minLineNumber = requireJavaReference(statement.getCondition()).getLineNumber();
    } else {
      this.minLineNumber = this.maxLineNumber;
    }

    this.statementCount = 2;
  }

  public override visitIfStatement(statement: IfStatement): void {
    requireJavaReference(statement.getCondition()).accept(this);
    this.safeAccept(statement.getStatements());
    this.minLineNumber = requireJavaReference(statement.getCondition()).getLineNumber();
    this.statementCount = 2;
  }

  public override visitIfElseStatement(statement: IfElseStatement): void {
    requireJavaReference(statement.getCondition()).accept(this);
    requireJavaReference(statement.getElseStatements()).accept(this);
    this.minLineNumber = requireJavaReference(statement.getCondition()).getLineNumber();
    this.statementCount = 2;
  }

  public override visitLabelStatement(statement: LabelStatement): void {
    this.minLineNumber = 0;
    this.maxLineNumber = 0;
    this.safeAccept(statement.getStatement());
    this.statementCount = 1;
  }

  public override visitLambdaExpressionStatement(statement: LambdaExpressionStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
    this.minLineNumber = requireJavaReference(statement.getExpression()).getLineNumber();
    this.statementCount = 1;
  }

  public override visitLocalVariableDeclarationStatement(
    statement: LocalVariableDeclarationStatement,
  ): void {
    this.visitLocalVariableDeclaration(statement as LocalVariableDeclaration);
    this.statementCount = 1;
  }

  public override visitReturnExpressionStatement(statement: ReturnExpressionStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
    this.minLineNumber = requireJavaReference(statement.getExpression()).getLineNumber();
    this.statementCount = 1;
  }

  public override visitSwitchStatement(statement: SwitchStatement): void {
    requireJavaReference(statement.getCondition()).accept(this);
    this.acceptListStatement(statement.getBlocks());
    this.minLineNumber = requireJavaReference(statement.getCondition()).getLineNumber();
    this.statementCount = 2;
  }

  public override visitSynchronizedStatement(statement: SynchronizedStatement): void {
    requireJavaReference(statement.getMonitor()).accept(this);
    this.safeAccept(statement.getStatements());
    this.minLineNumber = requireJavaReference(statement.getMonitor()).getLineNumber();
    this.statementCount = 2;
  }

  public override visitThrowStatement(statement: ThrowStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
    this.minLineNumber = requireJavaReference(statement.getExpression()).getLineNumber();
    this.statementCount = 1;
  }

  public override visitTryStatement(statement: TryStatement): void {
    requireJavaReference(statement.getTryStatements()).accept(this);
    const min = this.minLineNumber;
    this.safeAcceptListStatement(statement.getCatchClauses());
    this.safeAccept(statement.getFinallyStatements());
    this.minLineNumber = min;
    this.statementCount = 2;
  }

  public override visitTryStatementCatchClause(statement: TryStatementCatchClause): void {
    this.safeAccept(statement.getStatements());
  }

  public override visitTypeDeclarationStatement(_statement: TypeDeclarationStatement): void {
    this.minLineNumber = 0;
    this.maxLineNumber = 0;
    this.statementCount = 1;
  }

  public override visitWhileStatement(statement: WhileStatement): void {
    requireJavaReference(statement.getCondition()).accept(this);
    this.safeAccept(statement.getStatements());
    this.minLineNumber = requireJavaReference(statement.getCondition()).getLineNumber();
    this.statementCount = 2;
  }

  public override acceptListStatement(list: Iterable<Statement | null>): void {
    const values = indexedList(list);
    const size = values.size();

    switch (size) {
      case 0:
        this.minLineNumber = 0;
        this.maxLineNumber = 0;
        break;
      case 1:
        requireJavaReference(values.get(0)).accept(this);
        break;
      default: {
        requireJavaReference(values.get(0)).accept(this);
        const min = this.minLineNumber;
        requireJavaReference(values.get(size - 1)).accept(this);
        this.minLineNumber = min;
        this.statementCount = size;
        break;
      }
    }
  }

  public override safeAcceptListStatement(
    list: Iterable<Statement | null> | null,
  ): void {
    if (list === null || list === undefined) {
      this.minLineNumber = 0;
      this.maxLineNumber = 0;
    } else {
      this.acceptListStatement(list);
    }
  }

  public override visitConstructorInvocationExpression(
    expression: ConstructorInvocationExpression,
  ): void {
    const parameters = expression.getParameters();
    if (parameters === null) {
      this.maxLineNumber = expression.getLineNumber();
    } else {
      requireJavaReference(parameters).accept(this);
    }
  }

  public override visitSuperConstructorInvocationExpression(
    expression: SuperConstructorInvocationExpression,
  ): void {
    const parameters = expression.getParameters();
    if (parameters === null) {
      this.maxLineNumber = expression.getLineNumber();
    } else {
      requireJavaReference(parameters).accept(this);
    }
  }

  public override visitMethodInvocationExpression(expression: MethodInvocationExpression): void {
    const parameters = expression.getParameters();
    if (parameters === null) {
      this.maxLineNumber = expression.getLineNumber();
    } else {
      requireJavaReference(parameters).accept(this);
    }
  }

  public override visitNewArray(expression: NewArray): void {
    const dimensions = expression.getDimensionExpressionList();
    if (dimensions === null || dimensions === undefined) {
      this.maxLineNumber = expression.getLineNumber();
    } else {
      dimensions.accept(this);
    }
  }

  public override visitNewExpression(expression: NewExpression): void {
    const bodyDeclaration = expression.getBodyDeclaration();
    if (bodyDeclaration === null) {
      const parameters = expression.getParameters();
      if (parameters === null) {
        this.maxLineNumber = expression.getLineNumber();
      } else {
        requireJavaReference(parameters).accept(this);
      }
    } else {
      this.maxLineNumber = expression.getLineNumber() + 1;
    }
  }

  public override acceptListExpression(list: Iterable<Expression | null>): void {
    const values = indexedList(list);
    const size = values.size();
    if (size === 0) {
      this.maxLineNumber = 0;
    } else {
      requireJavaReference(values.get(size - 1)).accept(this);
    }
  }

  public override visitArrayExpression(expression: ArrayExpression): void {
    requireJavaReference(expression.getIndex()).accept(this);
  }

  public override visitBinaryOperatorExpression(expression: BinaryOperatorExpression): void {
    requireJavaReference(expression.getRightExpression()).accept(this);
  }

  public override visitCastExpression(expression: CastExpression): void {
    requireJavaReference(expression.getExpression()).accept(this);
  }

  public override visitLambdaFormalParametersExpression(
    expression: LambdaFormalParametersExpression,
  ): void {
    requireJavaReference(expression.getStatements()).accept(this);
  }

  public override visitLambdaIdentifiersExpression(expression: LambdaIdentifiersExpression): void {
    this.safeAccept(expression.getStatements());
  }

  public override visitNewInitializedArray(expression: NewInitializedArray): void {
    requireJavaReference(expression.getArrayInitializer()).accept(this);
  }

  public override visitParenthesesExpression(expression: ParenthesesExpression): void {
    requireJavaReference(expression.getExpression()).accept(this);
  }

  public override visitPostOperatorExpression(expression: PostOperatorExpression): void {
    requireJavaReference(expression.getExpression()).accept(this);
  }

  public override visitPreOperatorExpression(expression: PreOperatorExpression): void {
    requireJavaReference(expression.getExpression()).accept(this);
  }

  public override visitTernaryOperatorExpression(expression: TernaryOperatorExpression): void {
    requireJavaReference(expression.getFalseExpression()).accept(this);
  }

  public override visitBooleanExpression(expression: BooleanExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitConstructorReferenceExpression(
    expression: ConstructorReferenceExpression,
  ): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitDoubleConstantExpression(expression: DoubleConstantExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitEnumConstantReferenceExpression(
    expression: EnumConstantReferenceExpression,
  ): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitFloatConstantExpression(expression: FloatConstantExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitIntegerConstantExpression(expression: IntegerConstantExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitFieldReferenceExpression(expression: FieldReferenceExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitInstanceOfExpression(expression: InstanceOfExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitLengthExpression(expression: LengthExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpression,
  ): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitLongConstantExpression(expression: LongConstantExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitMethodReferenceExpression(expression: MethodReferenceExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitNullExpression(expression: NullExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitObjectTypeReferenceExpression(
    expression: ObjectTypeReferenceExpression,
  ): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitStringConstantExpression(expression: StringConstantExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitSuperExpression(expression: SuperExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitThisExpression(expression: ThisExpression): void {
    this.maxLineNumber = expression.getLineNumber();
  }

  public override visitTypeReferenceDotClassExpression(
    expression: TypeReferenceDotClassExpression,
  ): void {
    this.maxLineNumber = expression.getLineNumber();
  }

}
