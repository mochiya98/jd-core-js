/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { BooleanExpression } from "../../../../model/javasyntax/expression/BooleanExpression.ts";
import type { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import type { CommentExpression } from "../../../../model/javasyntax/expression/CommentExpression.ts";
import type { ConstructorInvocationExpression } from "../../../../model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import type { EnumConstantReferenceExpression } from "../../../../model/javasyntax/expression/EnumConstantReferenceExpression.ts";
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
import type { AssertStatement } from "../../../../model/javasyntax/statement/AssertStatement.ts";
import type { DoWhileStatement } from "../../../../model/javasyntax/statement/DoWhileStatement.ts";
import type { ExpressionStatement } from "../../../../model/javasyntax/statement/ExpressionStatement.ts";
import type { ForEachStatement } from "../../../../model/javasyntax/statement/ForEachStatement.ts";
import type { ForStatement } from "../../../../model/javasyntax/statement/ForStatement.ts";
import type { IfElseStatement } from "../../../../model/javasyntax/statement/IfElseStatement.ts";
import type { IfStatement } from "../../../../model/javasyntax/statement/IfStatement.ts";
import type { LambdaExpressionStatement } from "../../../../model/javasyntax/statement/LambdaExpressionStatement.ts";
import type { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import type { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import type { SwitchStatement } from "../../../../model/javasyntax/statement/SwitchStatement.ts";
import type { SynchronizedStatement } from "../../../../model/javasyntax/statement/SynchronizedStatement.ts";
import type { ThrowStatement } from "../../../../model/javasyntax/statement/ThrowStatement.ts";
import type { TryStatement } from "../../../../model/javasyntax/statement/TryStatement.ts";
import type { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

function isStatement(value: unknown): value is Statement {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) {
    return false;
  }

  const candidate = value as Partial<Record<keyof Statement, unknown>>;
  return (
    typeof candidate.accept === "function" &&
    typeof candidate.isStatements === "function" &&
    typeof candidate.getLineNumber === "function" &&
    typeof candidate.getFirst === "function" &&
    typeof candidate.iterator === "function"
  );
}

function castStatement(value: unknown): Statement | null {
  if (value === null) {
    return null;
  }

  if (!isStatement(value)) {
    throw javaError("ClassCastException");
  }

  return value;
}

export class SearchFirstLineNumberVisitor extends AbstractJavaSyntaxVisitor {
  protected lineNumber: number;

  public constructor() {
    super();
    this.lineNumber = -1;
  }

  public init(): void {
    this.lineNumber = -1;
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public override visitStatements(statements: Statements): void {
    if (this.lineNumber === -1) {
      for (const value of statements) {
        requireJavaReference(castStatement(value)).accept(this);

        if (this.lineNumber !== -1) {
          break;
        }
      }
    }
  }

  public override visitArrayExpression(expression: ArrayExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitBinaryOperatorExpression(expression: BinaryOperatorExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitBooleanExpression(expression: BooleanExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitCastExpression(expression: CastExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitCommentExpression(expression: CommentExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitConstructorInvocationExpression(expression: ConstructorInvocationExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitConstructorReferenceExpression(expression: ConstructorReferenceExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitDoubleConstantExpression(expression: DoubleConstantExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitEnumConstantReferenceExpression(expression: EnumConstantReferenceExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitFieldReferenceExpression(expression: FieldReferenceExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitFloatConstantExpression(expression: FloatConstantExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitIntegerConstantExpression(expression: IntegerConstantExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitInstanceOfExpression(expression: InstanceOfExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitLambdaFormalParametersExpression(expression: LambdaFormalParametersExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitLambdaIdentifiersExpression(expression: LambdaIdentifiersExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitLengthExpression(expression: LengthExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitLocalVariableReferenceExpression(expression: LocalVariableReferenceExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitLongConstantExpression(expression: LongConstantExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitMethodReferenceExpression(expression: MethodReferenceExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitNewArray(expression: NewArray): void { this.lineNumber = expression.getLineNumber(); }
  public override visitNewExpression(expression: NewExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitNewInitializedArray(expression: NewInitializedArray): void { this.lineNumber = expression.getLineNumber(); }
  public override visitNullExpression(expression: NullExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitObjectTypeReferenceExpression(expression: ObjectTypeReferenceExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitParenthesesExpression(expression: ParenthesesExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitPostOperatorExpression(expression: PostOperatorExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitPreOperatorExpression(expression: PreOperatorExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitStringConstantExpression(expression: StringConstantExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitSuperExpression(expression: SuperExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitTernaryOperatorExpression(expression: TernaryOperatorExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitThisExpression(expression: ThisExpression): void { this.lineNumber = expression.getLineNumber(); }
  public override visitTypeReferenceDotClassExpression(expression: TypeReferenceDotClassExpression): void { this.lineNumber = expression.getLineNumber(); }

  public override visitAssertStatement(statement: AssertStatement): void {
    requireJavaReference(statement.getCondition()).accept(this);
  }

  public override visitExpressionStatement(statement: ExpressionStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
  }

  public override visitForEachStatement(statement: ForEachStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
  }

  public override visitIfStatement(statement: IfStatement): void {
    requireJavaReference(statement.getCondition()).accept(this);
  }

  public override visitIfElseStatement(statement: IfElseStatement): void {
    requireJavaReference(statement.getCondition()).accept(this);
  }

  public override visitLambdaExpressionStatement(statement: LambdaExpressionStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
  }

  public override visitMethodInvocationExpression(expression: MethodInvocationExpression): void {
    requireJavaReference(expression.getExpression()).accept(this);
  }

  public override visitSwitchStatement(statement: SwitchStatement): void {
    requireJavaReference(statement.getCondition()).accept(this);
  }

  public override visitSynchronizedStatement(statement: SynchronizedStatement): void {
    requireJavaReference(statement.getMonitor()).accept(this);
  }

  public override visitThrowStatement(statement: ThrowStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
  }

  public override visitWhileStatement(statement: WhileStatement): void {
    if (statement.getCondition() !== null) {
      requireJavaReference(statement.getCondition()).accept(this);
    } else if (statement.getStatements() !== null) {
      requireJavaReference(statement.getStatements()).accept(this);
    }
  }

  public override visitDoWhileStatement(statement: DoWhileStatement): void {
    if (statement.getStatements() !== null) {
      requireJavaReference(statement.getStatements()).accept(this);
    } else if (statement.getCondition() !== null) {
      requireJavaReference(statement.getCondition()).accept(this);
    }
  }

  public override visitForStatement(statement: ForStatement): void {
    if (statement.getInit() !== null) {
      requireJavaReference(statement.getInit()).accept(this);
    } else if (statement.getCondition() !== null) {
      requireJavaReference(statement.getCondition()).accept(this);
    } else if (statement.getUpdate() !== null) {
      requireJavaReference(statement.getUpdate()).accept(this);
    } else if (statement.getStatements() !== null) {
      requireJavaReference(statement.getStatements()).accept(this);
    }
  }

  public override visitReturnExpressionStatement(statement: ReturnExpressionStatement): void {
    requireJavaReference(statement.getExpression()).accept(this);
  }

  public override visitTryStatement(statement: TryStatement): void {
    if (statement.getResources() !== null) {
      this.acceptListStatement(statement.getResources());
    } else {
      requireJavaReference(statement.getTryStatements()).accept(this);
    }
  }
}
