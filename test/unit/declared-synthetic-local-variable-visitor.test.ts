import assert from "node:assert/strict";
import test from "node:test";

import type { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import { DeclaredSyntheticLocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/DeclaredSyntheticLocalVariableVisitor.ts";

class InspectableVisitor extends DeclaredSyntheticLocalVariableVisitor {
  public references(): readonly LocalVariableReferenceExpression[] {
    return [...this.localVariableReferenceExpressions];
  }
}

test("declares a synthetic local only after every registered reference has been visited", () => {
  const variable = new GenericLocalVariable(1, 1, new GenericType("T"), "value");
  const first = new ClassFileLocalVariableReferenceExpression(1, 1, variable);
  const second = new ClassFileLocalVariableReferenceExpression(1, 2, variable);
  const visitor = new InspectableVisitor();

  first.accept(visitor);
  assert.equal(variable.isDeclared(), false);
  assert.deepEqual(visitor.references(), [first]);

  first.accept(visitor);
  assert.equal(variable.isDeclared(), false);
  assert.deepEqual(visitor.references(), [first, first]);

  second.accept(visitor);
  assert.equal(variable.isDeclared(), true);
  assert.deepEqual(visitor.references(), [first, first, second]);

  visitor.init();
  assert.deepEqual(visitor.references(), []);
});

import type { AbstractJavaSyntaxVisitor } from "../../src/org/jd/core/v1/model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { Declaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import type { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import type { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import type { LocalVariableDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclaration.ts";
import type { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { LocalVariableReferenceExpression as PlainLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import type { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import type { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import type { InstanceOfExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/InstanceOfExpression.ts";
import type { MethodReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodReferenceExpression.ts";
import type { NewArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewArray.ts";
import type { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import type { NewInitializedArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewInitializedArray.ts";
import type { ForEachStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForEachStatement.ts";
import type { SwitchStatementLabelBlock, SwitchStatementMultiLabelsBlock } from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import type { TryStatementCatchClause, TryStatementResource } from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.equal(error instanceof Error ? error.name : "unknown", name);
    return true;
  });
}

function visitable(events: string[], name: string): {
  accept(visitor: AbstractJavaSyntaxVisitor): void;
} {
  return {
    accept(_visitor: AbstractJavaSyntaxVisitor): void {
      events.push(name);
    },
  };
}

test("preserves Java cast, null, and duplicate-insensitive containsAll behavior", () => {
  const visitor = new InspectableVisitor();
  const plain = new PlainLocalVariableReferenceExpression(new GenericType("T"), "plain");
  assertJavaError(() => plain.accept(visitor), "ClassCastException");
  assert.deepEqual(visitor.references(), []);

  const nullVariable = new GenericLocalVariable(1, 1, new GenericType("T"), "null");
  const nullReference = new ClassFileLocalVariableReferenceExpression(1, 1, nullVariable);
  nullReference.setLocalVariable(null as unknown as GenericLocalVariable);
  assertJavaError(() => nullReference.accept(visitor), "NullPointerException");
  assert.deepEqual(visitor.references(), [nullReference]);

  const duplicateVariable = new GenericLocalVariable(1, 1, new GenericType("T"), "duplicate");
  const duplicateReference = new ClassFileLocalVariableReferenceExpression(1, 1, duplicateVariable);
  duplicateVariable.addReference(duplicateReference);
  duplicateReference.accept(visitor);
  assert.equal(duplicateVariable.isDeclared(), true);
});

test("visits only the declaration, expression, and statement children selected by the Java source", () => {
  const events: string[] = [];
  const visitor = new DeclaredSyntheticLocalVariableVisitor();
  const annotation = visitable(events, "annotation");
  const declarators = visitable(events, "declarators");
  const parameters = visitable(events, "parameters");
  const statements = visitable(events, "statements");
  const expression = visitable(events, "expression");
  const index = visitable(events, "index");
  const body = visitable(events, "body");
  const dimensions = visitable(events, "dimensions");
  const initializer = visitable(events, "initializer");

  visitor.visitFieldDeclaration({
    getAnnotationReferences: () => annotation,
    getFieldDeclarators: () => declarators,
  } as unknown as FieldDeclaration);
  visitor.visitFormalParameter({
    getAnnotationReferences: () => annotation,
  } as unknown as FormalParameter);
  visitor.visitLocalVariableDeclaration({
    getLocalVariableDeclarators: () => declarators,
  } as unknown as LocalVariableDeclaration);
  visitor.visitMethodDeclaration({
    getAnnotationReferences: () => annotation,
    getFormalParameters: () => parameters,
    getStatements: () => statements,
  } as unknown as MethodDeclaration);
  visitor.visitArrayExpression({
    getExpression: () => expression,
    getIndex: () => index,
  } as unknown as ArrayExpression);
  visitor.visitCastExpression({ getExpression: () => expression } as unknown as CastExpression);
  visitor.visitFieldReferenceExpression({ getExpression: () => expression } as unknown as FieldReferenceExpression);
  visitor.visitInstanceOfExpression({ getExpression: () => expression } as unknown as InstanceOfExpression);
  visitor.visitMethodReferenceExpression({ getExpression: () => expression } as unknown as MethodReferenceExpression);
  visitor.visitNewArray({ getDimensionExpressionList: () => dimensions } as unknown as NewArray);
  visitor.visitNewExpression({
    getParameters: () => parameters,
    getBodyDeclaration: () => body,
  } as unknown as NewExpression);
  visitor.visitNewInitializedArray({
    getArrayInitializer: () => [initializer as unknown as Declaration],
  } as unknown as NewInitializedArray);
  visitor.visitForEachStatement({
    getExpression: () => expression,
    getStatements: () => statements,
  } as unknown as ForEachStatement);
  visitor.visitSwitchStatementLabelBlock({
    getStatements: () => statements,
  } as unknown as SwitchStatementLabelBlock);
  visitor.visitSwitchStatementMultiLabelsBlock({
    getStatements: () => statements,
  } as unknown as SwitchStatementMultiLabelsBlock);
  visitor.visitTryStatementCatchClause({
    getStatements: () => statements,
  } as unknown as TryStatementCatchClause);
  visitor.visitTryStatementResource({
    getExpression: () => expression,
  } as unknown as TryStatementResource);

  assert.deepEqual(events, [
    "annotation", "declarators",
    "annotation",
    "declarators",
    "annotation", "parameters", "statements",
    "expression", "index",
    "expression",
    "expression",
    "expression",
    "expression",
    "dimensions",
    "parameters", "body",
    "initializer",
    "expression", "statements",
    "statements",
    "statements",
    "statements",
    "expression",
  ]);
});

test("exposes only the source-defined runtime methods", () => {
  assert.deepEqual(
    Object.getOwnPropertyNames(DeclaredSyntheticLocalVariableVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [
      "init",
      "visitArrayExpression",
      "visitCastExpression",
      "visitConstructorReferenceExpression",
      "visitDoubleConstantExpression",
      "visitFieldDeclaration",
      "visitFieldReferenceExpression",
      "visitFloatConstantExpression",
      "visitForEachStatement",
      "visitFormalParameter",
      "visitInstanceOfExpression",
      "visitIntegerConstantExpression",
      "visitLocalVariableDeclaration",
      "visitLocalVariableReferenceExpression",
      "visitLongConstantExpression",
      "visitMethodDeclaration",
      "visitMethodReferenceExpression",
      "visitNewArray",
      "visitNewExpression",
      "visitNewInitializedArray",
      "visitNullExpression",
      "visitObjectTypeReferenceExpression",
      "visitSwitchStatementLabelBlock",
      "visitSwitchStatementMultiLabelsBlock",
      "visitThisExpression",
      "visitTryStatementCatchClause",
      "visitTryStatementResource",
      "visitTypeReferenceDotClassExpression",
    ].sort(),
  );
});
