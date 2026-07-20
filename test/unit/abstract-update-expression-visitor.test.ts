import assert from "node:assert/strict";
import test from "node:test";

import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { AbstractUpdateExpressionVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AbstractUpdateExpressionVisitor.ts";

class IncrementingVisitor extends AbstractUpdateExpressionVisitor {
  public readonly updates: number[] = [];

  public update(baseExpression: BaseExpression | null): BaseExpression | null {
    return this.updateBaseExpression(baseExpression);
  }

  protected override updateExpression(expression: Expression): Expression {
    const value = expression.getIntegerValue();
    this.updates.push(value);
    return new IntegerConstantExpression(PrimitiveType.TYPE_INT, value + 10);
  }
}

test("updateBaseExpression preserves list identity while replacing elements in order", () => {
  const visitor = new IncrementingVisitor();
  const scalar = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1);
  const expressions = new Expressions(
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 2),
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 3),
  );

  assert.equal(visitor.update(null), null);

  const updatedScalar = visitor.update(scalar);
  assert.notEqual(updatedScalar, scalar);
  assert.equal(updatedScalar?.getFirst().getIntegerValue(), 11);

  const updatedList = visitor.update(expressions);
  assert.equal(updatedList, expressions);
  assert.deepEqual(
    Array.from(expressions, (expression) => expression.getIntegerValue()),
    [12, 13],
  );
  assert.deepEqual(visitor.updates, [1, 2, 3]);
});

function namedExpression(
  name: string,
  events: string[],
): Expression {
  const expression = {
    getLineNumber: (): number => 0,
    getType: () => PrimitiveType.TYPE_INT,
    getPriority: (): number => 0,
    isList: (): boolean => false,
    getFirst: (): Expression => expression as unknown as Expression,
    accept: (): void => {
      events.push(`accept:${name}`);
    },
  };
  return expression as unknown as Expression;
}

class RecordingVisitor extends AbstractUpdateExpressionVisitor {
  public readonly events: string[] = [];
  public readonly replacements = new Map<Expression, Expression>();

  protected override updateExpression(expression: Expression): Expression {
    this.events.push(`update:${expression.getStringValue()}`);
    return this.replacements.get(expression) ?? expression;
  }
}

function labeledExpression(name: string, events: string[]): Expression {
  const expression = namedExpression(name, events) as unknown as Expression & {
    getStringValue(): string;
  };
  expression.getStringValue = (): string => name;
  return expression;
}

test("method invocation replaces receiver before parameters but visits parameters before receiver", () => {
  const visitor = new RecordingVisitor();
  const receiver = labeledExpression("receiver", visitor.events);
  const parameter1 = labeledExpression("parameter1", visitor.events);
  const parameter2 = labeledExpression("parameter2", visitor.events);
  const receiverReplacement = labeledExpression("receiverReplacement", visitor.events);
  const parameter1Replacement = labeledExpression("parameter1Replacement", visitor.events);
  const parameter2Replacement = labeledExpression("parameter2Replacement", visitor.events);
  const parameters = new Expressions(parameter1, parameter2);
  let currentReceiver = receiver;
  let currentParameters: BaseExpression | null = parameters;

  visitor.replacements.set(receiver, receiverReplacement);
  visitor.replacements.set(parameter1, parameter1Replacement);
  visitor.replacements.set(parameter2, parameter2Replacement);

  visitor.visitMethodInvocationExpression({
    getExpression: () => currentReceiver,
    setExpression: (expression: Expression): void => {
      currentReceiver = expression;
    },
    getParameters: () => currentParameters,
    setParameters: (value: BaseExpression | null): void => {
      currentParameters = value;
    },
  } as never);

  assert.equal(currentReceiver, receiverReplacement);
  assert.equal(currentParameters, parameters);
  assert.deepEqual(Array.from(parameters), [
    parameter1Replacement,
    parameter2Replacement,
  ]);
  assert.deepEqual(visitor.events, [
    "update:receiver",
    "update:parameter1",
    "update:parameter2",
    "accept:parameter1Replacement",
    "accept:parameter2Replacement",
    "accept:receiverReplacement",
  ]);
});

test("new expressions update parameters without traversing their body declaration", () => {
  const visitor = new RecordingVisitor();
  const parameter = labeledExpression("parameter", visitor.events);
  const replacement = labeledExpression("replacement", visitor.events);
  let currentParameters: BaseExpression | null = parameter;

  visitor.replacements.set(parameter, replacement);

  visitor.visitNewExpression({
    getParameters: () => currentParameters,
    setParameters: (value: BaseExpression | null): void => {
      currentParameters = value;
    },
    getBodyDeclaration: () => ({
      accept: (): void => {
        visitor.events.push("accept:body");
      },
    }),
  } as never);

  assert.equal(currentParameters, replacement);
  assert.deepEqual(visitor.events, [
    "update:parameter",
    "accept:replacement",
  ]);
});

test("for statements preserve declaration, init, condition, update, and body order", () => {
  const visitor = new RecordingVisitor();
  const init = labeledExpression("init", visitor.events);
  const condition = labeledExpression("condition", visitor.events);
  const update = labeledExpression("update", visitor.events);
  const initReplacement = labeledExpression("initReplacement", visitor.events);
  const conditionReplacement = labeledExpression("conditionReplacement", visitor.events);
  const updateReplacement = labeledExpression("updateReplacement", visitor.events);
  let currentInit: BaseExpression | null = init;
  let currentCondition: Expression | null = condition;
  let currentUpdate: BaseExpression | null = update;

  visitor.replacements.set(init, initReplacement);
  visitor.replacements.set(condition, conditionReplacement);
  visitor.replacements.set(update, updateReplacement);

  visitor.visitForStatement({
    getDeclaration: () => ({
      accept: (): void => { visitor.events.push("accept:declaration"); },
    }),
    getInit: () => currentInit,
    setInit: (value: BaseExpression | null): void => {
      currentInit = value;
    },
    getCondition: () => currentCondition,
    setCondition: (value: Expression | null): void => {
      currentCondition = value;
    },
    getUpdate: () => currentUpdate,
    setUpdate: (value: BaseExpression | null): void => {
      currentUpdate = value;
    },
    getStatements: () => ({
      accept: (): void => { visitor.events.push("accept:body"); },
    }),
  } as never);

  assert.equal(currentInit, initReplacement);
  assert.equal(currentCondition, conditionReplacement);
  assert.equal(currentUpdate, updateReplacement);
  assert.deepEqual(visitor.events, [
    "accept:declaration",
    "update:init",
    "accept:initReplacement",
    "update:condition",
    "accept:conditionReplacement",
    "update:update",
    "accept:updateReplacement",
    "accept:body",
  ]);
});

test("the class declares the exact Java override surface as named visitor methods", () => {
  const methods = Object.getOwnPropertyNames(
    AbstractUpdateExpressionVisitor.prototype,
  )
    .filter((name) => name.startsWith("visit"))
    .sort();

  assert.deepEqual(methods, [
    "visitAnnotationDeclaration",
    "visitAnnotationElementValue",
    "visitAnnotationReference",
    "visitArrayExpression",
    "visitAssertStatement",
    "visitBinaryOperatorExpression",
    "visitBreakStatement",
    "visitByteCodeStatement",
    "visitCastExpression",
    "visitClassDeclaration",
    "visitConstructorDeclaration",
    "visitConstructorInvocationExpression",
    "visitConstructorReferenceExpression",
    "visitContinueStatement",
    "visitDoWhileStatement",
    "visitDoubleConstantExpression",
    "visitElementValueArrayInitializerElementValue",
    "visitEnumConstantReferenceExpression",
    "visitEnumDeclaration",
    "visitEnumDeclarationConstant",
    "visitExpressionElementValue",
    "visitExpressionStatement",
    "visitExpressionVariableInitializer",
    "visitFieldDeclaration",
    "visitFieldDeclarator",
    "visitFieldReferenceExpression",
    "visitFloatConstantExpression",
    "visitForEachStatement",
    "visitForStatement",
    "visitFormalParameter",
    "visitIfElseStatement",
    "visitIfStatement",
    "visitInnerObjectReference",
    "visitInnerObjectType",
    "visitInstanceOfExpression",
    "visitIntegerConstantExpression",
    "visitInterfaceDeclaration",
    "visitLambdaExpressionStatement",
    "visitLambdaFormalParametersExpression",
    "visitLengthExpression",
    "visitLocalVariableDeclaration",
    "visitLocalVariableDeclarator",
    "visitLocalVariableReferenceExpression",
    "visitLongConstantExpression",
    "visitMethodDeclaration",
    "visitMethodInvocationExpression",
    "visitMethodReferenceExpression",
    "visitNewArray",
    "visitNewExpression",
    "visitNewInitializedArray",
    "visitNullExpression",
    "visitObjectReference",
    "visitObjectType",
    "visitObjectTypeReferenceExpression",
    "visitParenthesesExpression",
    "visitPostOperatorExpression",
    "visitPreOperatorExpression",
    "visitReturnExpressionStatement",
    "visitReturnStatement",
    "visitStringConstantExpression",
    "visitSuperConstructorInvocationExpression",
    "visitSuperExpression",
    "visitSwitchStatement",
    "visitSwitchStatementDefaultLabel",
    "visitSwitchStatementExpressionLabel",
    "visitSynchronizedStatement",
    "visitTernaryOperatorExpression",
    "visitThisExpression",
    "visitThrowStatement",
    "visitTryStatementCatchClause",
    "visitTryStatementResource",
    "visitTypeArguments",
    "visitTypeParameterWithTypeBounds",
    "visitTypeReferenceDotClassExpression",
    "visitTypes",
    "visitWhileStatement",
    "visitWildcardExtendsTypeArgument",
    "visitWildcardSuperTypeArgument",
  ].sort());
});
