/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { CompilationUnit } from "./CompilationUnit.ts";
import type { AnnotationDeclaration } from "./declaration/AnnotationDeclaration.ts";
import type { ArrayVariableInitializer } from "./declaration/ArrayVariableInitializer.ts";
import type { BodyDeclaration } from "./declaration/BodyDeclaration.ts";
import type { ClassDeclaration } from "./declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "./declaration/ConstructorDeclaration.ts";
import type { Declaration } from "./declaration/Declaration.ts";
import type { DeclarationVisitor } from "./declaration/DeclarationVisitor.ts";
import type {
  EnumDeclaration,
  EnumDeclarationConstant,
} from "./declaration/EnumDeclaration.ts";
import type { ExpressionVariableInitializer } from "./declaration/ExpressionVariableInitializer.ts";
import type { FieldDeclaration } from "./declaration/FieldDeclaration.ts";
import type { FieldDeclarator } from "./declaration/FieldDeclarator.ts";
import type { FieldDeclarators } from "./declaration/FieldDeclarators.ts";
import type { FormalParameter } from "./declaration/FormalParameter.ts";
import type { FormalParameters } from "./declaration/FormalParameters.ts";
import type { InstanceInitializerDeclaration } from "./declaration/InstanceInitializerDeclaration.ts";
import type { InterfaceDeclaration } from "./declaration/InterfaceDeclaration.ts";
import type { LocalVariableDeclaration } from "./declaration/LocalVariableDeclaration.ts";
import type { LocalVariableDeclarator } from "./declaration/LocalVariableDeclarator.ts";
import type { LocalVariableDeclarators } from "./declaration/LocalVariableDeclarators.ts";
import type { MemberDeclarations } from "./declaration/MemberDeclarations.ts";
import type { MethodDeclaration } from "./declaration/MethodDeclaration.ts";
import type { ModuleDeclaration } from "./declaration/ModuleDeclaration.ts";
import type { StaticInitializerDeclaration } from "./declaration/StaticInitializerDeclaration.ts";
import type { TypeDeclaration } from "./declaration/TypeDeclaration.ts";
import type { TypeDeclarations } from "./declaration/TypeDeclarations.ts";
import type { ArrayExpression } from "./expression/ArrayExpression.ts";
import type { BaseExpression } from "./expression/BaseExpression.ts";
import type { BinaryOperatorExpression } from "./expression/BinaryOperatorExpression.ts";
import type { BooleanExpression } from "./expression/BooleanExpression.ts";
import type { CastExpression } from "./expression/CastExpression.ts";
import type { CommentExpression } from "./expression/CommentExpression.ts";
import type { ConstructorInvocationExpression } from "./expression/ConstructorInvocationExpression.ts";
import type { ConstructorReferenceExpression } from "./expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "./expression/DoubleConstantExpression.ts";
import type { EnumConstantReferenceExpression } from "./expression/EnumConstantReferenceExpression.ts";
import type { Expression } from "./expression/Expression.ts";
import type { ExpressionVisitor } from "./expression/ExpressionVisitor.ts";
import type { Expressions } from "./expression/Expressions.ts";
import type { FieldReferenceExpression } from "./expression/FieldReferenceExpression.ts";
import type { FloatConstantExpression } from "./expression/FloatConstantExpression.ts";
import type { InstanceOfExpression } from "./expression/InstanceOfExpression.ts";
import type { IntegerConstantExpression } from "./expression/IntegerConstantExpression.ts";
import type { LambdaFormalParametersExpression } from "./expression/LambdaFormalParametersExpression.ts";
import type { LambdaIdentifiersExpression } from "./expression/LambdaIdentifiersExpression.ts";
import type { LengthExpression } from "./expression/LengthExpression.ts";
import type { LocalVariableReferenceExpression } from "./expression/LocalVariableReferenceExpression.ts";
import type { LongConstantExpression } from "./expression/LongConstantExpression.ts";
import type { MethodInvocationExpression } from "./expression/MethodInvocationExpression.ts";
import type { MethodReferenceExpression } from "./expression/MethodReferenceExpression.ts";
import type { NewArray } from "./expression/NewArray.ts";
import type { NewExpression } from "./expression/NewExpression.ts";
import type { NewInitializedArray } from "./expression/NewInitializedArray.ts";
import type { NoExpression } from "./expression/NoExpression.ts";
import type { NullExpression } from "./expression/NullExpression.ts";
import type { ObjectTypeReferenceExpression } from "./expression/ObjectTypeReferenceExpression.ts";
import type { ParenthesesExpression } from "./expression/ParenthesesExpression.ts";
import type { PostOperatorExpression } from "./expression/PostOperatorExpression.ts";
import type { PreOperatorExpression } from "./expression/PreOperatorExpression.ts";
import type { StringConstantExpression } from "./expression/StringConstantExpression.ts";
import type { SuperConstructorInvocationExpression } from "./expression/SuperConstructorInvocationExpression.ts";
import type { SuperExpression } from "./expression/SuperExpression.ts";
import type { TernaryOperatorExpression } from "./expression/TernaryOperatorExpression.ts";
import type { ThisExpression } from "./expression/ThisExpression.ts";
import type { TypeReferenceDotClassExpression } from "./expression/TypeReferenceDotClassExpression.ts";
import type { AnnotationElementValue } from "./reference/AnnotationElementValue.ts";
import type { AnnotationReference } from "./reference/AnnotationReference.ts";
import type { AnnotationReferences } from "./reference/AnnotationReferences.ts";
import type { ElementValueArrayInitializerElementValue } from "./reference/ElementValueArrayInitializerElementValue.ts";
import type { ElementValuePair } from "./reference/ElementValuePair.ts";
import type { ElementValuePairs } from "./reference/ElementValuePairs.ts";
import type { ElementValues } from "./reference/ElementValues.ts";
import type { ExpressionElementValue } from "./reference/ExpressionElementValue.ts";
import type { InnerObjectReference } from "./reference/InnerObjectReference.ts";
import type { ObjectReference } from "./reference/ObjectReference.ts";
import type { Reference } from "./reference/Reference.ts";
import type { ReferenceVisitor } from "./reference/ReferenceVisitor.ts";
import type { AssertStatement } from "./statement/AssertStatement.ts";
import type { BaseStatement } from "./statement/BaseStatement.ts";
import type { BreakStatement } from "./statement/BreakStatement.ts";
import type { ByteCodeStatement } from "./statement/ByteCodeStatement.ts";
import type { CommentStatement } from "./statement/CommentStatement.ts";
import type { ContinueStatement } from "./statement/ContinueStatement.ts";
import type { DoWhileStatement } from "./statement/DoWhileStatement.ts";
import type { ExpressionStatement } from "./statement/ExpressionStatement.ts";
import type { ForEachStatement } from "./statement/ForEachStatement.ts";
import type { ForStatement } from "./statement/ForStatement.ts";
import type { IfElseStatement } from "./statement/IfElseStatement.ts";
import type { IfStatement } from "./statement/IfStatement.ts";
import type { LabelStatement } from "./statement/LabelStatement.ts";
import type { LambdaExpressionStatement } from "./statement/LambdaExpressionStatement.ts";
import type { LocalVariableDeclarationStatement } from "./statement/LocalVariableDeclarationStatement.ts";
import type { NoStatement } from "./statement/NoStatement.ts";
import type { ReturnExpressionStatement } from "./statement/ReturnExpressionStatement.ts";
import type { ReturnStatement } from "./statement/ReturnStatement.ts";
import type { Statement } from "./statement/Statement.ts";
import type { StatementVisitor } from "./statement/StatementVisitor.ts";
import type { Statements } from "./statement/Statements.ts";
import type {
  SwitchStatement,
  SwitchStatementDefaultLabel,
  SwitchStatementExpressionLabel,
  SwitchStatementLabelBlock,
  SwitchStatementMultiLabelsBlock,
} from "./statement/SwitchStatement.ts";
import type { SynchronizedStatement } from "./statement/SynchronizedStatement.ts";
import type { ThrowStatement } from "./statement/ThrowStatement.ts";
import type {
  TryStatement,
  TryStatementCatchClause,
  TryStatementResource,
} from "./statement/TryStatement.ts";
import type { TypeDeclarationStatement } from "./statement/TypeDeclarationStatement.ts";
import type { WhileStatement } from "./statement/WhileStatement.ts";
import { AbstractTypeArgumentVisitor } from "./type/AbstractTypeArgumentVisitor.ts";
import type { BaseType } from "./type/BaseType.ts";
import type { BaseTypeParameter } from "./type/BaseTypeParameter.ts";
import type { Type } from "./type/Type.ts";
import type { TypeArgumentVisitable } from "./type/TypeArgumentVisitable.ts";
import type { TypeParameter } from "./type/TypeParameter.ts";
import type { TypeParameterVisitor } from "./type/TypeParameterVisitor.ts";
import type { TypeParameters } from "./type/TypeParameters.ts";
import type { TypeParameterWithTypeBounds } from "./type/TypeParameterWithTypeBounds.ts";
import type { Types } from "./type/Types.ts";
import type { TypeVisitor } from "./type/TypeVisitor.ts";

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

type SyntaxVisitable =
  | Declaration
  | BaseExpression
  | Reference
  | BaseStatement
  | BaseType
  | BaseTypeParameter
  | TypeArgumentVisitable;

export abstract class AbstractJavaSyntaxVisitor
  extends AbstractTypeArgumentVisitor
  implements
    DeclarationVisitor,
    ExpressionVisitor,
    ReferenceVisitor,
    StatementVisitor,
    TypeVisitor,
    TypeParameterVisitor
{
  public visitCompilationUnit(compilationUnit: CompilationUnit): void {
    this.acceptDeclarationRequired(compilationUnit.getTypeDeclarations());
  }

  public visitAnnotationDeclaration(declaration: AnnotationDeclaration): void {
    this.safeAcceptDeclaration(declaration.getAnnotationDeclarators());
    this.safeAcceptDeclaration(declaration.getBodyDeclaration());
    this.safeAcceptReference(declaration.getAnnotationReferences());
  }

  public visitArrayVariableInitializer(declaration: ArrayVariableInitializer): void {
    this.acceptListDeclaration(declaration);
  }

  public visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.safeAcceptDeclaration(declaration.getMemberDeclarations());
  }

  public visitClassDeclaration(declaration: ClassDeclaration): void {
    this.safeAcceptType(declaration.getSuperType());
    this.safeAcceptTypeParameter(declaration.getTypeParameters());
    this.safeAcceptType(declaration.getInterfaces());
    this.safeAcceptReference(declaration.getAnnotationReferences());
    this.safeAcceptDeclaration(declaration.getBodyDeclaration());
  }

  public visitCommentStatement(_statement: CommentStatement): void {}
  public visitCommentExpression(_expression: CommentExpression): void {}

  public visitConstructorInvocationExpression(expression: ConstructorInvocationExpression): void {
    this.acceptTypeRequired(expression.getType());
    this.safeAcceptExpression(expression.getParameters());
  }

  public visitConstructorDeclaration(declaration: ConstructorDeclaration): void {
    this.safeAcceptReference(declaration.getAnnotationReferences());
    this.safeAcceptDeclaration(declaration.getFormalParameters());
    this.safeAcceptType(declaration.getExceptionTypes());
    this.safeAcceptStatement(declaration.getStatements());
  }

  public visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.visitTypeDeclaration(declaration);
    this.safeAcceptType(declaration.getInterfaces());
    this.safeAcceptListDeclaration(declaration.getConstants());
    this.safeAcceptDeclaration(declaration.getBodyDeclaration());
  }

  public visitEnumDeclarationConstant(declaration: EnumDeclarationConstant): void {
    this.safeAcceptReference(declaration.getAnnotationReferences());
    this.safeAcceptExpression(declaration.getArguments());
    this.safeAcceptDeclaration(declaration.getBodyDeclaration());
  }

  public visitExpressions(list: Expressions): void {
    this.acceptListExpression(list);
  }

  public visitExpressionVariableInitializer(declaration: ExpressionVariableInitializer): void {
    this.acceptExpressionRequired(declaration.getExpression());
  }

  public visitFieldDeclaration(declaration: FieldDeclaration): void {
    this.acceptTypeRequired(declaration.getType());
    this.safeAcceptReference(declaration.getAnnotationReferences());
    this.acceptDeclarationRequired(declaration.getFieldDeclarators());
  }

  public visitFieldDeclarator(declarator: FieldDeclarator): void {
    this.safeAcceptDeclaration(declarator.getVariableInitializer());
  }

  public visitFieldDeclarators(list: FieldDeclarators): void {
    this.acceptListDeclaration(list);
  }

  public visitFormalParameter(declaration: FormalParameter): void {
    this.acceptTypeRequired(declaration.getType());
    this.safeAcceptReference(declaration.getAnnotationReferences());
  }

  public visitFormalParameters(list: FormalParameters): void {
    this.acceptListDeclaration(list);
  }

  public visitInstanceInitializerDeclaration(declaration: InstanceInitializerDeclaration): void {
    this.safeAcceptStatement(declaration.getStatements());
  }

  public visitInterfaceDeclaration(declaration: InterfaceDeclaration): void {
    this.safeAcceptType(declaration.getInterfaces());
    this.safeAcceptReference(declaration.getAnnotationReferences());
    this.safeAcceptDeclaration(declaration.getBodyDeclaration());
  }

  public visitLocalVariableDeclaration(declaration: LocalVariableDeclaration): void {
    this.acceptTypeRequired(declaration.getType());
    this.acceptDeclarationRequired(declaration.getLocalVariableDeclarators());
  }

  public visitLocalVariableDeclarator(declarator: LocalVariableDeclarator): void {
    this.safeAcceptDeclaration(declarator.getVariableInitializer());
  }

  public visitLocalVariableDeclarators(declarators: LocalVariableDeclarators): void {
    this.acceptListDeclaration(declarators);
  }

  public visitMethodDeclaration(declaration: MethodDeclaration): void {
    this.acceptTypeRequired(declaration.getReturnedType());
    this.safeAcceptReference(declaration.getAnnotationReferences());
    this.safeAcceptDeclaration(declaration.getFormalParameters());
    this.safeAcceptType(declaration.getExceptionTypes());
    this.safeAcceptStatement(declaration.getStatements());
  }

  public visitMemberDeclarations(declarations: MemberDeclarations): void {
    this.acceptListDeclaration(declarations);
  }

  public visitModuleDeclaration(_declaration: ModuleDeclaration): void {}

  public visitTypeDeclarations(list: TypeDeclarations): void {
    this.acceptListDeclaration(list);
  }

  public visitArrayExpression(expression: ArrayExpression): void {
    this.acceptTypeRequired(expression.getType());
    this.acceptExpressionRequired(expression.getExpression());
    this.acceptExpressionRequired(expression.getIndex());
  }

  public visitBinaryOperatorExpression(expression: BinaryOperatorExpression): void {
    this.acceptExpressionRequired(expression.getLeftExpression());
    this.acceptExpressionRequired(expression.getRightExpression());
  }

  public visitBooleanExpression(_expression: BooleanExpression): void {}

  public visitCastExpression(expression: CastExpression): void {
    this.acceptTypeRequired(expression.getType());
    this.acceptExpressionRequired(expression.getExpression());
  }

  public visitConstructorReferenceExpression(expression: ConstructorReferenceExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitDoubleConstantExpression(expression: DoubleConstantExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitEnumConstantReferenceExpression(expression: EnumConstantReferenceExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitFieldReferenceExpression(expression: FieldReferenceExpression): void {
    this.acceptTypeRequired(expression.getType());
    this.safeAcceptExpression(expression.getExpression());
  }

  public visitFloatConstantExpression(expression: FloatConstantExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitIntegerConstantExpression(expression: IntegerConstantExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitInstanceOfExpression(expression: InstanceOfExpression): void {
    this.acceptTypeRequired(expression.getType());
    this.acceptExpressionRequired(expression.getExpression());
  }

  public visitLambdaFormalParametersExpression(expression: LambdaFormalParametersExpression): void {
    this.safeAcceptDeclaration(expression.getFormalParameters());
    this.acceptStatementRequired(expression.getStatements());
  }

  public visitLambdaIdentifiersExpression(expression: LambdaIdentifiersExpression): void {
    this.safeAcceptStatement(expression.getStatements());
  }

  public visitLengthExpression(expression: LengthExpression): void {
    this.acceptExpressionRequired(expression.getExpression());
  }

  public visitLocalVariableReferenceExpression(expression: LocalVariableReferenceExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitLongConstantExpression(expression: LongConstantExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitMethodInvocationExpression(expression: MethodInvocationExpression): void {
    this.acceptExpressionRequired(expression.getExpression());
    this.safeAcceptTypeArgument(expression.getNonWildcardTypeArguments());
    this.safeAcceptExpression(expression.getParameters());
  }

  public visitMethodReferenceExpression(expression: MethodReferenceExpression): void {
    this.acceptExpressionRequired(expression.getExpression());
  }

  public visitNewArray(expression: NewArray): void {
    this.acceptTypeRequired(expression.getType());
    this.safeAcceptExpression(expression.getDimensionExpressionList());
  }

  public visitNewExpression(expression: NewExpression): void {
    this.acceptTypeRequired(expression.getType());
    this.safeAcceptExpression(expression.getParameters());
  }

  public visitNewInitializedArray(expression: NewInitializedArray): void {
    this.acceptTypeRequired(expression.getType());
    this.safeAcceptDeclaration(expression.getArrayInitializer());
  }

  public visitNoExpression(_expression: NoExpression): void {}

  public visitNullExpression(expression: NullExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitTypeReferenceDotClassExpression(expression: TypeReferenceDotClassExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitObjectTypeReferenceExpression(expression: ObjectTypeReferenceExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitParenthesesExpression(expression: ParenthesesExpression): void {
    this.acceptExpressionRequired(expression.getExpression());
  }

  public visitPostOperatorExpression(expression: PostOperatorExpression): void {
    this.acceptExpressionRequired(expression.getExpression());
  }

  public visitPreOperatorExpression(expression: PreOperatorExpression): void {
    this.acceptExpressionRequired(expression.getExpression());
  }

  public visitStringConstantExpression(_expression: StringConstantExpression): void {}

  public visitSuperConstructorInvocationExpression(expression: SuperConstructorInvocationExpression): void {
    this.acceptTypeRequired(expression.getType());
    this.safeAcceptExpression(expression.getParameters());
  }

  public visitSuperExpression(expression: SuperExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitTernaryOperatorExpression(expression: TernaryOperatorExpression): void {
    this.acceptExpressionRequired(expression.getCondition());
    this.acceptExpressionRequired(expression.getTrueExpression());
    this.acceptExpressionRequired(expression.getFalseExpression());
  }

  public visitThisExpression(expression: ThisExpression): void {
    this.acceptTypeRequired(expression.getType());
  }

  public visitAnnotationReference(reference: AnnotationReference): void {
    this.safeAcceptReference(reference.getElementValue());
    this.safeAcceptReference(reference.getElementValuePairs());
  }

  public visitAnnotationReferences(list: AnnotationReferences<AnnotationReference>): void {
    this.acceptListReference(list);
  }

  public visitExpressionElementValue(reference: ExpressionElementValue): void {
    this.acceptExpressionRequired(reference.getExpression());
  }

  public visitElementValueArrayInitializerElementValue(reference: ElementValueArrayInitializerElementValue): void {
    this.safeAcceptReference(reference.getElementValueArrayInitializer());
  }

  public visitAnnotationElementValue(reference: AnnotationElementValue): void {
    this.safeAcceptReference(reference.getElementValue());
    this.safeAcceptReference(reference.getElementValuePairs());
  }

  public visitElementValues(list: ElementValues): void {
    this.acceptListReference(list);
  }

  public visitElementValuePair(reference: ElementValuePair): void {
    this.acceptReferenceRequired(reference.getElementValue());
  }

  public visitElementValuePairs(list: ElementValuePairs): void {
    this.acceptListReference(list);
  }

  public visitObjectReference(reference: ObjectReference): void {
    this.visitObjectType(reference);
  }

  public visitInnerObjectReference(reference: InnerObjectReference): void {
    this.visitInnerObjectType(reference);
  }

  public visitAssertStatement(statement: AssertStatement): void {
    this.acceptExpressionRequired(statement.getCondition());
    this.safeAcceptExpression(statement.getMessage());
  }

  public visitBreakStatement(_statement: BreakStatement): void {}
  public visitByteCodeStatement(_statement: ByteCodeStatement): void {}
  public visitContinueStatement(_statement: ContinueStatement): void {}

  public visitDoWhileStatement(statement: DoWhileStatement): void {
    this.safeAcceptExpression(statement.getCondition());
    this.safeAcceptStatement(statement.getStatements());
  }

  public visitExpressionStatement(statement: ExpressionStatement): void {
    this.acceptExpressionRequired(statement.getExpression());
  }

  public visitForEachStatement(statement: ForEachStatement): void {
    this.acceptTypeRequired(statement.getType());
    this.acceptExpressionRequired(statement.getExpression());
    this.safeAcceptStatement(statement.getStatements());
  }

  public visitForStatement(statement: ForStatement): void {
    this.safeAcceptLocalVariableDeclaration(statement.getDeclaration());
    this.safeAcceptExpression(statement.getInit());
    this.safeAcceptExpression(statement.getCondition());
    this.safeAcceptExpression(statement.getUpdate());
    this.safeAcceptStatement(statement.getStatements());
  }

  public visitIfStatement(statement: IfStatement): void {
    this.acceptExpressionRequired(statement.getCondition());
    this.safeAcceptStatement(statement.getStatements());
  }

  public visitIfElseStatement(statement: IfElseStatement): void {
    this.acceptExpressionRequired(statement.getCondition());
    this.safeAcceptStatement(statement.getStatements());
    this.acceptStatementRequired(statement.getElseStatements());
  }

  public visitLabelStatement(statement: LabelStatement): void {
    this.safeAcceptStatement(statement.getStatement());
  }

  public visitLambdaExpressionStatement(statement: LambdaExpressionStatement): void {
    this.acceptExpressionRequired(statement.getExpression());
  }

  public visitLocalVariableDeclarationStatement(statement: LocalVariableDeclarationStatement): void {
    this.visitLocalVariableDeclaration(statement);
  }

  public visitNoStatement(_statement: NoStatement): void {}

  public visitReturnExpressionStatement(statement: ReturnExpressionStatement): void {
    this.acceptExpressionRequired(statement.getExpression());
  }

  public visitReturnStatement(_statement: ReturnStatement): void {}

  public visitStatements(list: Statements): void {
    this.acceptListStatement(list);
  }

  public visitSwitchStatement(statement: SwitchStatement): void {
    this.acceptExpressionRequired(statement.getCondition());
    this.acceptListStatement(statement.getBlocks());
  }

  public visitSwitchStatementDefaultLabel(_statement: SwitchStatementDefaultLabel): void {}

  public visitSwitchStatementExpressionLabel(statement: SwitchStatementExpressionLabel): void {
    this.acceptExpressionRequired(statement.getExpression());
  }

  public visitSwitchStatementLabelBlock(statement: SwitchStatementLabelBlock): void {
    this.acceptStatementRequired(statement.getLabel());
    this.acceptStatementRequired(statement.getStatements());
  }

  public visitSwitchStatementMultiLabelsBlock(statement: SwitchStatementMultiLabelsBlock): void {
    this.safeAcceptListStatement(statement.getLabels());
    this.acceptStatementRequired(statement.getStatements());
  }

  public visitSynchronizedStatement(statement: SynchronizedStatement): void {
    this.acceptExpressionRequired(statement.getMonitor());
    this.safeAcceptStatement(statement.getStatements());
  }

  public visitThrowStatement(statement: ThrowStatement): void {
    this.acceptExpressionRequired(statement.getExpression());
  }

  public visitTryStatement(statement: TryStatement): void {
    this.safeAcceptListStatement(statement.getResources());
    this.acceptStatementRequired(statement.getTryStatements());
    this.safeAcceptListStatement(statement.getCatchClauses());
    this.safeAcceptStatement(statement.getFinallyStatements());
  }

  public visitTryStatementCatchClause(statement: TryStatementCatchClause): void {
    this.acceptTypeRequired(statement.getType());
    this.safeAcceptStatement(statement.getStatements());
  }

  public visitTryStatementResource(statement: TryStatementResource): void {
    this.acceptTypeRequired(statement.getType());
    this.acceptExpressionRequired(statement.getExpression());
  }

  public visitStaticInitializerDeclaration(declaration: StaticInitializerDeclaration): void {
    this.safeAcceptStatement(declaration.getStatements());
  }

  public visitTypeDeclarationStatement(statement: TypeDeclarationStatement): void {
    this.acceptDeclarationRequired(statement.getTypeDeclaration());
  }

  public visitWhileStatement(statement: WhileStatement): void {
    this.acceptExpressionRequired(statement.getCondition());
    this.safeAcceptStatement(statement.getStatements());
  }

  public visitTypeParameter(_parameter: TypeParameter): void {}

  public visitTypeParameterWithTypeBounds(parameter: TypeParameterWithTypeBounds): void {
    this.acceptTypeRequired(parameter.getTypeBounds());
  }

  public visitTypeParameters(parameters: TypeParameters): void {
    for (const parameter of parameters) {
      this.acceptTypeParameterRequired(parameter);
    }
  }

  public visitTypeDeclaration(declaration: TypeDeclaration): void {
    this.safeAcceptReference(declaration.getAnnotationReferences());
  }

  public visitTypes(types: Types): void {
    for (const type of types) {
      this.acceptTypeRequired(type);
    }
  }

  public acceptListDeclaration(list: Iterable<Declaration | null>): void {
    for (const declaration of requireValue(list)) {
      this.acceptDeclarationRequired(declaration);
    }
  }

  public acceptListExpression(list: Iterable<Expression | null>): void {
    for (const expression of requireValue(list)) {
      this.acceptExpressionRequired(expression);
    }
  }

  public acceptListReference(list: Iterable<Reference | null>): void {
    for (const reference of requireValue(list)) {
      this.acceptReferenceRequired(reference);
    }
  }

  public acceptListStatement(list: Iterable<Statement | null>): void {
    for (const statement of requireValue(list)) {
      this.acceptStatementRequired(statement);
    }
  }

  public override safeAccept(visitable: SyntaxVisitable | null): void {
    if (visitable === null || visitable === undefined) {
      return;
    }

    if ("accept" in visitable) {
      visitable.accept(this);
      return;
    }

    if ("acceptTypeVisitor" in visitable) {
      visitable.acceptTypeVisitor(this);
      return;
    }

    visitable.acceptTypeArgumentVisitor(this);
  }

  public safeAcceptListDeclaration(list: Iterable<Declaration | null> | null): void {
    if (list !== null && list !== undefined) {
      this.acceptListDeclaration(list);
    }
  }

  public safeAcceptListStatement(list: Iterable<Statement | null> | null): void {
    if (list !== null && list !== undefined) {
      this.acceptListStatement(list);
    }
  }


  private safeAcceptDeclaration(declaration: Declaration | null | undefined): void {
    if (declaration !== null && declaration !== undefined) {
      this.acceptDeclarationRequired(declaration);
    }
  }

  private safeAcceptExpression(expression: BaseExpression | Expression | null | undefined): void {
    if (expression !== null && expression !== undefined) {
      this.acceptExpressionRequired(expression);
    }
  }

  private safeAcceptReference(reference: Reference | null | undefined): void {
    if (reference !== null && reference !== undefined) {
      this.acceptReferenceRequired(reference);
    }
  }

  private safeAcceptStatement(statement: BaseStatement | Statement | null | undefined): void {
    if (statement !== null && statement !== undefined) {
      this.acceptStatementRequired(statement);
    }
  }

  private safeAcceptType(type: BaseType | Type | null | undefined): void {
    if (type !== null && type !== undefined) {
      this.acceptTypeRequired(type);
    }
  }

  private safeAcceptTypeParameter(parameter: BaseTypeParameter | null | undefined): void {
    if (parameter !== null && parameter !== undefined) {
      this.acceptTypeParameterRequired(parameter);
    }
  }

  private safeAcceptTypeArgument(visitable: TypeArgumentVisitable | null | undefined): void {
    if (visitable !== null && visitable !== undefined) {
      visitable.acceptTypeArgumentVisitor(this);
    }
  }

  private safeAcceptLocalVariableDeclaration(
    declaration: LocalVariableDeclaration | null | undefined,
  ): void {
    if (declaration !== null && declaration !== undefined) {
      this.visitLocalVariableDeclaration(declaration);
    }
  }

  private acceptDeclarationRequired(declaration: Declaration | null | undefined): void {
    requireValue(declaration).accept(this);
  }

  private acceptExpressionRequired(expression: Expression | BaseExpression | null | undefined): void {
    requireValue(expression).accept(this);
  }

  private acceptReferenceRequired(reference: Reference | null | undefined): void {
    requireValue(reference).accept(this);
  }

  private acceptStatementRequired(statement: Statement | BaseStatement | null | undefined): void {
    requireValue(statement).accept(this);
  }

  private acceptTypeRequired(type: BaseType | Type | null | undefined): void {
    requireValue(type).acceptTypeVisitor(this);
  }

  private acceptTypeParameterRequired(parameter: BaseTypeParameter | null | undefined): void {
    requireValue(parameter).accept(this);
  }
}
