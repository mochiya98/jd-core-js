import assert from "node:assert/strict";
import test from "node:test";

import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { DoWhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/DoWhileStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { ForStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForStatement.ts";
import { IfElseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfElseStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import {
  SwitchStatement,
  SwitchStatementLabelBlock,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import {
  TryStatement,
  TryStatementCatchClause,
  TryStatementResource,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { PrimitiveType as PrimitiveTypes } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import { RemoveLastContinueStatementVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/RemoveLastContinueStatementVisitor.ts";
import { SearchFirstLineNumberVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SearchFirstLineNumberVisitor.ts";
import { SearchFromOffsetVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SearchFromOffsetVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

function lineStatement(lineNumber: number): ExpressionStatement {
  return new ExpressionStatement(new BooleanExpression(lineNumber, true));
}

class DerivedContinueStatement extends ContinueStatement {}

class RecordingSearchFromOffsetVisitor extends SearchFromOffsetVisitor {
  public primitiveVisits = 0;

  public override visitPrimitiveType(_type: PrimitiveType): void {
    this.primitiveVisits++;
  }
}

test("SearchFirstLineNumberVisitor retains sentinel state and source-selected first-match order", () => {
  const visitor = new SearchFirstLineNumberVisitor();
  assert.equal(visitor.getLineNumber(), -1);

  const statements = new Statements();
  statements.add(lineStatement(11));
  statements.add(null as unknown as Statement);
  statements.accept(visitor);
  assert.equal(visitor.getLineNumber(), 11);

  new BooleanExpression(99, true).accept(visitor);
  assert.equal(visitor.getLineNumber(), 99);
  statements.accept(visitor);
  assert.equal(visitor.getLineNumber(), 99);

  visitor.init();
  new WhileStatement(null, new Statements(lineStatement(21))).accept(visitor);
  assert.equal(visitor.getLineNumber(), 21);

  visitor.init();
  new DoWhileStatement(
    new BooleanExpression(23, true),
    new Statements(lineStatement(22)),
  ).accept(visitor);
  assert.equal(visitor.getLineNumber(), 22);

  visitor.init();
  new ForStatement(
    null,
    new BooleanExpression(31, true),
    new Expressions(new BooleanExpression(32, true)),
    new Statements(lineStatement(33)),
  ).accept(visitor);
  assert.equal(visitor.getLineNumber(), 31);

  visitor.init();
  new MethodInvocationExpression(
    PrimitiveTypes.TYPE_INT,
    new BooleanExpression(41, true),
    "Owner",
    "method",
    "()I",
    new BooleanExpression(42, true),
  ).accept(visitor);
  assert.equal(visitor.getLineNumber(), 41);

  visitor.init();
  const resources = new DefaultList<TryStatementResource | null>(
    new TryStatementResource(ObjectType.TYPE_OBJECT, null, new BooleanExpression(51, true)),
  );
  new TryStatement(
    resources,
    new Statements(lineStatement(52)),
    null,
    null,
  ).accept(visitor);
  assert.equal(visitor.getLineNumber(), 51);
});

test("SearchFirstLineNumberVisitor preserves direct Java null dereference boundaries", () => {
  const visitor = new SearchFirstLineNumberVisitor();
  assertJavaError(
    () => new ExpressionStatement(null).accept(visitor),
    "NullPointerException",
  );

  visitor.init();
  assertJavaError(
    () => new TryStatement(null, null, null).accept(visitor),
    "NullPointerException",
  );
});

test("SearchFromOffsetVisitor retains the minimum offset, reset sentinel, skipped types, and cast timing", () => {
  const type = new GenericType("T");
  const variable = new GenericLocalVariable(1, 0, type, "value");
  const high = new ClassFileLocalVariableReferenceExpression(1, 30, variable);
  const low = new ClassFileLocalVariableReferenceExpression(2, 10, variable);
  const visitor = new RecordingSearchFromOffsetVisitor();

  assert.equal(visitor.getOffset(), 2_147_483_647);
  new Expressions([high, low, high]).accept(visitor);
  assert.equal(visitor.getOffset(), 10);

  visitor.init();
  assert.equal(visitor.getOffset(), 2_147_483_647);
  new IntegerConstantExpression(PrimitiveTypes.TYPE_INT, 1).accept(visitor);
  assert.equal(visitor.primitiveVisits, 0);

  const plain = new LocalVariableReferenceExpression(type, "plain");
  assertJavaError(() => plain.accept(visitor), "ClassCastException");
  assertJavaError(
    () => visitor.visitLocalVariableReferenceExpression(null as never),
    "NullPointerException",
  );
});

test("RemoveLastContinueStatementVisitor strips only trailing exact ContinueStatement instances recursively", () => {
  const visitor = new RemoveLastContinueStatementVisitor();
  const top = new Statements(
    BreakStatement.BREAK,
    ContinueStatement.CONTINUE,
    ContinueStatement.CONTINUE,
  );
  top.accept(visitor);
  assert.deepEqual([...top], [BreakStatement.BREAK]);

  const derived = new DerivedContinueStatement("derived");
  const exactClass = new Statements(BreakStatement.BREAK, derived);
  exactClass.accept(visitor);
  assert.equal(exactClass.size(), 2);
  assert.equal(exactClass.getLast(), derived);

  const thenStatements = new Statements(
    BreakStatement.BREAK,
    ContinueStatement.CONTINUE,
  );
  const elseStatements = new Statements(
    BreakStatement.BREAK,
    ContinueStatement.CONTINUE,
  );
  new Statements(
    new IfElseStatement(
      BooleanExpression.TRUE,
      thenStatements,
      elseStatements,
    ),
  ).accept(visitor);
  assert.equal(thenStatements.size(), 1);
  assert.equal(elseStatements.size(), 1);

  const tryStatements = new Statements(
    BreakStatement.BREAK,
    ContinueStatement.CONTINUE,
  );
  const catchStatements = new Statements(
    BreakStatement.BREAK,
    ContinueStatement.CONTINUE,
  );
  const finallyStatements = new Statements(
    BreakStatement.BREAK,
    ContinueStatement.CONTINUE,
  );
  const catches = new DefaultList<TryStatementCatchClause | null>(
    new TryStatementCatchClause(1, null, "e", catchStatements),
  );
  new Statements(
    new TryStatement(tryStatements, catches, finallyStatements),
  ).accept(visitor);
  assert.equal(tryStatements.size(), 1);
  assert.equal(catchStatements.size(), 1);
  assert.equal(finallyStatements.size(), 1);

  const switchStatements = new Statements(
    BreakStatement.BREAK,
    ContinueStatement.CONTINUE,
  );
  const blocks = new DefaultList<SwitchStatementLabelBlock | null>(
    new SwitchStatementLabelBlock(
      SwitchStatement.DEFAULT_LABEL,
      switchStatements,
    ),
  );
  new Statements(new SwitchStatement(BooleanExpression.TRUE, blocks)).accept(
    visitor,
  );
  assert.equal(switchStatements.size(), 1);

  const loopStatements = new Statements(
    BreakStatement.BREAK,
    ContinueStatement.CONTINUE,
  );
  new Statements(
    new WhileStatement(BooleanExpression.TRUE, loopStatements),
  ).accept(visitor);
  assert.equal(loopStatements.size(), 2);
});

test("RemoveLastContinueStatementVisitor preserves Java partial mutation and raw-list failures", () => {
  const visitor = new RemoveLastContinueStatementVisitor();
  const thenStatements = new Statements(
    BreakStatement.BREAK,
    ContinueStatement.CONTINUE,
  );
  const partial = new Statements(
    new IfElseStatement(BooleanExpression.TRUE, thenStatements, null),
  );

  assertJavaError(() => partial.accept(visitor), "NullPointerException");
  assert.equal(thenStatements.size(), 1);

  const nullLast = new Statements();
  nullLast.add(null as unknown as Statement);
  assertJavaError(() => nullLast.accept(visitor), "NullPointerException");

  const invalidLast = new Statements();
  invalidLast.add("not-a-statement" as unknown as Statement);
  assertJavaError(() => invalidLast.accept(visitor), "ClassCastException");
});

test("the converter search and tail visitors expose only their source-defined runtime methods", () => {
  assert.deepEqual(
    Object.getOwnPropertyNames(SearchFirstLineNumberVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [
      "getLineNumber",
      "init",
      "visitArrayExpression",
      "visitAssertStatement",
      "visitBinaryOperatorExpression",
      "visitBooleanExpression",
      "visitCastExpression",
      "visitCommentExpression",
      "visitConstructorInvocationExpression",
      "visitConstructorReferenceExpression",
      "visitDoWhileStatement",
      "visitDoubleConstantExpression",
      "visitEnumConstantReferenceExpression",
      "visitExpressionStatement",
      "visitFieldReferenceExpression",
      "visitFloatConstantExpression",
      "visitForEachStatement",
      "visitForStatement",
      "visitIfElseStatement",
      "visitIfStatement",
      "visitInstanceOfExpression",
      "visitIntegerConstantExpression",
      "visitLambdaExpressionStatement",
      "visitLambdaFormalParametersExpression",
      "visitLambdaIdentifiersExpression",
      "visitLengthExpression",
      "visitLocalVariableReferenceExpression",
      "visitLongConstantExpression",
      "visitMethodInvocationExpression",
      "visitMethodReferenceExpression",
      "visitNewArray",
      "visitNewExpression",
      "visitNewInitializedArray",
      "visitNullExpression",
      "visitObjectTypeReferenceExpression",
      "visitParenthesesExpression",
      "visitPostOperatorExpression",
      "visitPreOperatorExpression",
      "visitReturnExpressionStatement",
      "visitStatements",
      "visitStringConstantExpression",
      "visitSuperExpression",
      "visitSwitchStatement",
      "visitSynchronizedStatement",
      "visitTernaryOperatorExpression",
      "visitThisExpression",
      "visitThrowStatement",
      "visitTryStatement",
      "visitTypeReferenceDotClassExpression",
      "visitWhileStatement",
    ].sort(),
  );

  assert.deepEqual(
    Object.getOwnPropertyNames(SearchFromOffsetVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [
      "getOffset",
      "init",
      "visitDiamondTypeArgument",
      "visitGenericType",
      "visitInnerObjectType",
      "visitIntegerConstantExpression",
      "visitLocalVariableReferenceExpression",
      "visitObjectType",
      "visitPrimitiveType",
      "visitTypeArguments",
      "visitWildcardExtendsTypeArgument",
      "visitWildcardSuperTypeArgument",
      "visitWildcardTypeArgument",
    ].sort(),
  );

  assert.deepEqual(
    Object.getOwnPropertyNames(RemoveLastContinueStatementVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [
      "visitAssertStatement",
      "visitBreakStatement",
      "visitByteCodeStatement",
      "visitCommentStatement",
      "visitContinueStatement",
      "visitDoWhileStatement",
      "visitExpressionStatement",
      "visitForEachStatement",
      "visitForStatement",
      "visitIfElseStatement",
      "visitIfStatement",
      "visitLabelStatement",
      "visitLambdaExpressionStatement",
      "visitLocalVariableDeclarationStatement",
      "visitReturnExpressionStatement",
      "visitReturnStatement",
      "visitStatements",
      "visitSwitchStatement",
      "visitSwitchStatementExpressionLabel",
      "visitSwitchStatementLabelBlock",
      "visitSwitchStatementMultiLabelsBlock",
      "visitSynchronizedStatement",
      "visitThrowStatement",
      "visitTryStatement",
      "visitTryStatementCatchClause",
      "visitTryStatementResource",
      "visitTypeDeclarationStatement",
      "visitWhileStatement",
    ].sort(),
  );
});
