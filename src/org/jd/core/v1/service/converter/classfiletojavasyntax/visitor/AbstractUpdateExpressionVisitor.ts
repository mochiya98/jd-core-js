/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { AnnotationDeclaration } from "../../../../model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { ClassDeclaration } from "../../../../model/javasyntax/declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import type {
  EnumDeclaration,
  EnumDeclarationConstant,
} from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { ExpressionVariableInitializer } from "../../../../model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import type { FormalParameter } from "../../../../model/javasyntax/declaration/FormalParameter.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { LocalVariableDeclaration } from "../../../../model/javasyntax/declaration/LocalVariableDeclaration.ts";
import type { LocalVariableDeclarator } from "../../../../model/javasyntax/declaration/LocalVariableDeclarator.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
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
import type { AnnotationElementValue } from "../../../../model/javasyntax/reference/AnnotationElementValue.ts";
import type { AnnotationReference } from "../../../../model/javasyntax/reference/AnnotationReference.ts";
import type { ElementValueArrayInitializerElementValue } from "../../../../model/javasyntax/reference/ElementValueArrayInitializerElementValue.ts";
import type { ExpressionElementValue } from "../../../../model/javasyntax/reference/ExpressionElementValue.ts";
import type { InnerObjectReference } from "../../../../model/javasyntax/reference/InnerObjectReference.ts";
import type { ObjectReference } from "../../../../model/javasyntax/reference/ObjectReference.ts";
import type { AssertStatement } from "../../../../model/javasyntax/statement/AssertStatement.ts";
import type { BreakStatement } from "../../../../model/javasyntax/statement/BreakStatement.ts";
import type { ByteCodeStatement } from "../../../../model/javasyntax/statement/ByteCodeStatement.ts";
import type { ContinueStatement } from "../../../../model/javasyntax/statement/ContinueStatement.ts";
import type { DoWhileStatement } from "../../../../model/javasyntax/statement/DoWhileStatement.ts";
import type { ExpressionStatement } from "../../../../model/javasyntax/statement/ExpressionStatement.ts";
import type { ForEachStatement } from "../../../../model/javasyntax/statement/ForEachStatement.ts";
import type { ForStatement } from "../../../../model/javasyntax/statement/ForStatement.ts";
import type { IfElseStatement } from "../../../../model/javasyntax/statement/IfElseStatement.ts";
import type { IfStatement } from "../../../../model/javasyntax/statement/IfStatement.ts";
import type { LambdaExpressionStatement } from "../../../../model/javasyntax/statement/LambdaExpressionStatement.ts";
import type { ReturnExpressionStatement } from "../../../../model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { ReturnStatement } from "../../../../model/javasyntax/statement/ReturnStatement.ts";
import type {
  SwitchStatement,
  SwitchStatementDefaultLabel,
  SwitchStatementExpressionLabel,
} from "../../../../model/javasyntax/statement/SwitchStatement.ts";
import type { SynchronizedStatement } from "../../../../model/javasyntax/statement/SynchronizedStatement.ts";
import type { ThrowStatement } from "../../../../model/javasyntax/statement/ThrowStatement.ts";
import type {
  TryStatementCatchClause,
  TryStatementResource,
} from "../../../../model/javasyntax/statement/TryStatement.ts";
import type { WhileStatement } from "../../../../model/javasyntax/statement/WhileStatement.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import type { TypeParameterWithTypeBounds } from "../../../../model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import type { Types } from "../../../../model/javasyntax/type/Types.ts";
import type { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import type { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";

export abstract class AbstractUpdateExpressionVisitor extends AbstractJavaSyntaxVisitor {
  protected abstract updateExpression(expression: Expression): Expression;

  protected updateBaseExpression(
    baseExpression: BaseExpression | null,
  ): BaseExpression | null {
    if (baseExpression === null) {
      return null;
    }

    if (baseExpression.isList()) {
      const iterator = baseExpression.getList().listIterator();

      while (iterator.hasNext()) {
        iterator.set(this.updateExpression(iterator.next()));
      }

      return baseExpression;
    }

    return this.updateExpression(baseExpression.getFirst());
  }

  public override visitAnnotationDeclaration(declaration: AnnotationDeclaration): void {
    this.safeAccept(declaration.getAnnotationDeclarators());
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.visitInterfaceDeclaration(declaration);
  }

  public override visitConstructorInvocationExpression(
    expression: ConstructorInvocationExpression,
  ): void {
    if (expression.getParameters() !== null) {
      expression.setParameters(this.updateBaseExpression(expression.getParameters()));
      expression.getParameters()!.accept(this);
    }
  }

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    this.safeAccept(declaration.getStatements());
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitEnumDeclarationConstant(
    declaration: EnumDeclarationConstant,
  ): void {
    if (declaration.getArguments() !== null) {
      declaration.setArguments(this.updateBaseExpression(declaration.getArguments()));
      declaration.getArguments()!.accept(this);
    }
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitExpressionVariableInitializer(
    declaration: ExpressionVariableInitializer,
  ): void {
    if (declaration.getExpression() !== null) {
      declaration.setExpression(this.updateExpression(declaration.getExpression()));
      declaration.getExpression().accept(this);
    }
  }

  public override visitFieldDeclaration(declaration: FieldDeclaration): void {
    declaration.getFieldDeclarators().accept(this);
  }

  public override visitFieldDeclarator(declaration: FieldDeclarator): void {
    this.safeAccept(declaration.getVariableInitializer());
  }

  public override visitFormalParameter(_declaration: FormalParameter): void {}

  public override visitInterfaceDeclaration(declaration: InterfaceDeclaration): void {
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitLocalVariableDeclaration(
    declaration: LocalVariableDeclaration,
  ): void {
    declaration.getLocalVariableDeclarators()!.accept(this);
  }

  public override visitLocalVariableDeclarator(
    declarator: LocalVariableDeclarator,
  ): void {
    this.safeAccept(declarator.getVariableInitializer());
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    this.safeAccept(declaration.getAnnotationReferences());
    this.safeAccept(declaration.getStatements());
  }

  public override visitArrayExpression(expression: ArrayExpression): void {
    expression.setExpression(this.updateExpression(expression.getExpression()));
    expression.setIndex(this.updateExpression(expression.getIndex()));
    expression.getExpression().accept(this);
    expression.getIndex().accept(this);
  }

  public override visitBinaryOperatorExpression(
    expression: BinaryOperatorExpression,
  ): void {
    expression.setLeftExpression(
      this.updateExpression(expression.getLeftExpression()),
    );
    expression.setRightExpression(
      this.updateExpression(expression.getRightExpression()),
    );
    expression.getLeftExpression().accept(this);
    expression.getRightExpression().accept(this);
  }

  public override visitCastExpression(expression: CastExpression): void {
    expression.setExpression(this.updateExpression(expression.getExpression()));
    expression.getExpression().accept(this);
  }

  public override visitFieldReferenceExpression(
    expression: FieldReferenceExpression,
  ): void {
    if (expression.getExpression() !== null) {
      expression.setExpression(
        this.updateExpression(expression.getExpression()!),
      );
      expression.getExpression()!.accept(this);
    }
  }

  public override visitInstanceOfExpression(expression: InstanceOfExpression): void {
    if (expression.getExpression() !== null) {
      expression.setExpression(
        this.updateExpression(expression.getExpression()),
      );
      expression.getExpression().accept(this);
    }
  }

  public override visitLambdaFormalParametersExpression(
    expression: LambdaFormalParametersExpression,
  ): void {
    expression.getStatements()!.accept(this);
  }

  public override visitLengthExpression(expression: LengthExpression): void {
    expression.setExpression(this.updateExpression(expression.getExpression()));
    expression.getExpression().accept(this);
  }

  public override visitMethodInvocationExpression(
    expression: MethodInvocationExpression,
  ): void {
    expression.setExpression(this.updateExpression(expression.getExpression()));
    if (expression.getParameters() !== null) {
      expression.setParameters(this.updateBaseExpression(expression.getParameters()));
      expression.getParameters()!.accept(this);
    }
    expression.getExpression().accept(this);
  }

  public override visitMethodReferenceExpression(
    expression: MethodReferenceExpression,
  ): void {
    expression.setExpression(this.updateExpression(expression.getExpression()));
    expression.getExpression().accept(this);
  }

  public override visitNewArray(expression: NewArray): void {
    if (expression.getDimensionExpressionList() !== null) {
      expression.setDimensionExpressionList(
        this.updateBaseExpression(expression.getDimensionExpressionList()),
      );
      expression.getDimensionExpressionList()!.accept(this);
    }
  }

  public override visitNewExpression(expression: NewExpression): void {
    if (expression.getParameters() !== null) {
      expression.setParameters(this.updateBaseExpression(expression.getParameters()));
      expression.getParameters()!.accept(this);
    }
  }

  public override visitNewInitializedArray(expression: NewInitializedArray): void {
    this.safeAccept(expression.getArrayInitializer());
  }

  public override visitParenthesesExpression(
    expression: ParenthesesExpression,
  ): void {
    expression.setExpression(this.updateExpression(expression.getExpression()));
    expression.getExpression().accept(this);
  }

  public override visitPostOperatorExpression(
    expression: PostOperatorExpression,
  ): void {
    expression.setExpression(this.updateExpression(expression.getExpression()));
    expression.getExpression().accept(this);
  }

  public override visitPreOperatorExpression(
    expression: PreOperatorExpression,
  ): void {
    expression.setExpression(this.updateExpression(expression.getExpression()));
    expression.getExpression().accept(this);
  }

  public override visitSuperConstructorInvocationExpression(
    expression: SuperConstructorInvocationExpression,
  ): void {
    if (expression.getParameters() !== null) {
      expression.setParameters(this.updateBaseExpression(expression.getParameters()));
      expression.getParameters()!.accept(this);
    }
  }

  public override visitTernaryOperatorExpression(
    expression: TernaryOperatorExpression,
  ): void {
    expression.setCondition(this.updateExpression(expression.getCondition()));
    expression.setTrueExpression(
      this.updateExpression(expression.getTrueExpression()),
    );
    expression.setFalseExpression(
      this.updateExpression(expression.getFalseExpression()),
    );
    expression.getCondition().accept(this);
    expression.getTrueExpression().accept(this);
    expression.getFalseExpression().accept(this);
  }

  public override visitExpressionElementValue(reference: ExpressionElementValue): void {
    reference.setExpression(this.updateExpression(reference.getExpression()!));
    reference.getExpression()!.accept(this);
  }

  public override visitAssertStatement(statement: AssertStatement): void {
    statement.setCondition(this.updateExpression(statement.getCondition()));
    statement.getCondition().accept(this);
    this.safeAccept(statement.getMessage());
  }

  public override visitDoWhileStatement(statement: DoWhileStatement): void {
    statement.setCondition(this.updateExpression(statement.getCondition()));
    this.safeAccept(statement.getCondition());
    this.safeAccept(statement.getStatements());
  }

  public override visitExpressionStatement(statement: ExpressionStatement): void {
    statement.setExpression(this.updateExpression(statement.getExpression()));
    statement.getExpression().accept(this);
  }

  public override visitForEachStatement(statement: ForEachStatement): void {
    statement.setExpression(this.updateExpression(statement.getExpression()));
    statement.getExpression().accept(this);
    this.safeAccept(statement.getStatements());
  }

  public override visitForStatement(statement: ForStatement): void {
    this.safeAccept(statement.getDeclaration());
    if (statement.getInit() !== null) {
      statement.setInit(this.updateBaseExpression(statement.getInit()));
      statement.getInit()!.accept(this);
    }
    if (statement.getCondition() !== null) {
      statement.setCondition(this.updateExpression(statement.getCondition()!));
      statement.getCondition()!.accept(this);
    }
    if (statement.getUpdate() !== null) {
      statement.setUpdate(this.updateBaseExpression(statement.getUpdate()));
      statement.getUpdate()!.accept(this);
    }
    this.safeAccept(statement.getStatements());
  }

  public override visitIfStatement(statement: IfStatement): void {
    statement.setCondition(this.updateExpression(statement.getCondition()));
    statement.getCondition().accept(this);
    this.safeAccept(statement.getStatements());
  }

  public override visitIfElseStatement(statement: IfElseStatement): void {
    statement.setCondition(this.updateExpression(statement.getCondition()));
    statement.getCondition().accept(this);
    this.safeAccept(statement.getStatements());
    statement.getElseStatements().accept(this);
  }

  public override visitLambdaExpressionStatement(
    statement: LambdaExpressionStatement,
  ): void {
    statement.setExpression(this.updateExpression(statement.getExpression()));
    statement.getExpression().accept(this);
  }

  public override visitReturnExpressionStatement(
    statement: ReturnExpressionStatement,
  ): void {
    statement.setExpression(this.updateExpression(statement.getExpression()));
    statement.getExpression().accept(this);
  }

  public override visitSwitchStatement(statement: SwitchStatement): void {
    statement.setCondition(this.updateExpression(statement.getCondition()));
    statement.getCondition().accept(this);
    this.acceptListStatement(statement.getBlocks());
  }

  public override visitSwitchStatementExpressionLabel(
    statement: SwitchStatementExpressionLabel,
  ): void {
    statement.setExpression(this.updateExpression(statement.getExpression()));
    statement.getExpression().accept(this);
  }

  public override visitSynchronizedStatement(
    statement: SynchronizedStatement,
  ): void {
    statement.setMonitor(this.updateExpression(statement.getMonitor()));
    statement.getMonitor().accept(this);
    this.safeAccept(statement.getStatements());
  }

  public override visitThrowStatement(statement: ThrowStatement): void {
    statement.setExpression(this.updateExpression(statement.getExpression()));
    statement.getExpression().accept(this);
  }

  public override visitTryStatementCatchClause(
    statement: TryStatementCatchClause,
  ): void {
    this.safeAccept(statement.getStatements());
  }

  public override visitTryStatementResource(statement: TryStatementResource): void {
    statement.setExpression(this.updateExpression(statement.getExpression()));
    statement.getExpression().accept(this);
  }

  public override visitWhileStatement(statement: WhileStatement): void {
    statement.setCondition(this.updateExpression(statement.getCondition()));
    statement.getCondition().accept(this);
    this.safeAccept(statement.getStatements());
  }

  public override visitConstructorReferenceExpression(
    _expression: ConstructorReferenceExpression,
  ): void {}
  public override visitDoubleConstantExpression(
    _expression: DoubleConstantExpression,
  ): void {}
  public override visitEnumConstantReferenceExpression(
    _expression: EnumConstantReferenceExpression,
  ): void {}
  public override visitFloatConstantExpression(
    _expression: FloatConstantExpression,
  ): void {}
  public override visitIntegerConstantExpression(
    _expression: IntegerConstantExpression,
  ): void {}
  public override visitLocalVariableReferenceExpression(
    _expression: LocalVariableReferenceExpression,
  ): void {}
  public override visitLongConstantExpression(
    _expression: LongConstantExpression,
  ): void {}
  public override visitNullExpression(_expression: NullExpression): void {}
  public override visitTypeReferenceDotClassExpression(
    _expression: TypeReferenceDotClassExpression,
  ): void {}
  public override visitObjectTypeReferenceExpression(
    _expression: ObjectTypeReferenceExpression,
  ): void {}
  public override visitStringConstantExpression(
    _expression: StringConstantExpression,
  ): void {}
  public override visitSuperExpression(_expression: SuperExpression): void {}
  public override visitThisExpression(_expression: ThisExpression): void {}
  public override visitAnnotationReference(_reference: AnnotationReference): void {}
  public override visitElementValueArrayInitializerElementValue(
    _reference: ElementValueArrayInitializerElementValue,
  ): void {}
  public override visitAnnotationElementValue(
    _reference: AnnotationElementValue,
  ): void {}
  public override visitObjectReference(_reference: ObjectReference): void {}
  public override visitBreakStatement(_statement: BreakStatement): void {}
  public override visitByteCodeStatement(_statement: ByteCodeStatement): void {}
  public override visitContinueStatement(_statement: ContinueStatement): void {}
  public override visitReturnStatement(_statement: ReturnStatement): void {}
  public override visitSwitchStatementDefaultLabel(
    _statement: SwitchStatementDefaultLabel,
  ): void {}

  public override visitInnerObjectReference(_reference: InnerObjectReference): void {}
  public override visitTypeArguments(_type: TypeArguments): void {}
  public override visitWildcardExtendsTypeArgument(
    _type: WildcardExtendsTypeArgument,
  ): void {}
  public override visitObjectType(_type: ObjectType): void {}
  public override visitInnerObjectType(_type: InnerObjectType): void {}
  public override visitWildcardSuperTypeArgument(
    _type: WildcardSuperTypeArgument,
  ): void {}
  public override visitTypes(_list: Types): void {}
  public override visitTypeParameterWithTypeBounds(
    _type: TypeParameterWithTypeBounds,
  ): void {}
}
