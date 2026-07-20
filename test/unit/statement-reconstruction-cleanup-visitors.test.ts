import assert from "node:assert/strict";
import test from "node:test";

import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { TryStatementResource } from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { ClassFileTryStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileTryStatement.ts";
import { MergeTryWithResourcesStatementVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/MergeTryWithResourcesStatementVisitor.ts";

test("MergeTryWithResourcesStatementVisitor merges a sole nested resource-only try in place", () => {
  const resources = new DefaultList<TryStatementResource | null>(
    new TryStatementResource(
      ObjectType.TYPE_OBJECT,
      "resource",
      BooleanExpression.TRUE,
    ),
  );
  const innerBody = new Statements(
    new ExpressionStatement(new BooleanExpression(11, true)),
  );
  const inner = new ClassFileTryStatement(
    resources,
    innerBody,
    null,
    null,
    false,
    false,
  );
  const outerBody = new Statements(inner);
  const outer = new ClassFileTryStatement(
    outerBody,
    null,
    null,
    false,
    false,
  );

  outer.accept(new MergeTryWithResourcesStatementVisitor());

  assert.equal(outer.getTryStatements(), innerBody);
  assert.equal(outer.getResources(), resources);
});

import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LongConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LongConstantExpression.ts";
import { TernaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TernaryOperatorExpression.ts";
import { IfStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { ThrowStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ThrowStatement.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { TryStatementCatchClause } from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { RemoveBinaryOpReturnStatementsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/RemoveBinaryOpReturnStatementsVisitor.ts";
import { RemoveFinallyStatementsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/RemoveFinallyStatementsVisitor.ts";
import { UpdateIntegerConstantTypeVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateIntegerConstantTypeVisitor.ts";

function localVariableMakerSpy(removed: unknown[]): LocalVariableMaker {
  return {
    removeLocalVariable(localVariable: unknown): void {
      removed.push(localVariable);
    },
  } as unknown as LocalVariableMaker;
}

test("RemoveBinaryOpReturnStatementsVisitor collapses the synthetic assignment by identity and source order", () => {
  const variable = new GenericLocalVariable(2, 0, new GenericType("T"), null);
  const left = new ClassFileLocalVariableReferenceExpression(8, 20, variable);
  const returnedReference = new ClassFileLocalVariableReferenceExpression(
    12,
    21,
    variable,
  );
  const value = new IntegerConstantExpression(5, PrimitiveType.TYPE_INT, 42);
  const assignment = new BinaryOperatorExpression(
    8,
    PrimitiveType.TYPE_INT,
    left,
    "=",
    value,
    16,
  );
  const result = new ReturnExpressionStatement(12, returnedReference);
  const statements = new Statements(
    new ExpressionStatement(assignment),
    result,
  );
  const removed: unknown[] = [];

  statements.accept(
    new RemoveBinaryOpReturnStatementsVisitor(localVariableMakerSpy(removed)),
  );

  assert.equal(statements.size(), 1);
  assert.equal(statements.getFirst(), result);
  assert.equal(result.getExpression(), value);
  assert.equal(result.getLineNumber(), 5);
  assert.deepEqual(removed, [variable]);
});

test("RemoveBinaryOpReturnStatementsVisitor leaves named or multiply-referenced locals unchanged", () => {
  const named = new GenericLocalVariable(2, 0, new GenericType("T"), "value");
  const namedLeft = new ClassFileLocalVariableReferenceExpression(1, 1, named);
  const namedReturn = new ClassFileLocalVariableReferenceExpression(2, 2, named);
  const namedStatements = new Statements(
    new ExpressionStatement(
      new BinaryOperatorExpression(
        1,
        PrimitiveType.TYPE_INT,
        namedLeft,
        "=",
        new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1),
        16,
      ),
    ),
    new ReturnExpressionStatement(2, namedReturn),
  );

  namedStatements.accept(
    new RemoveBinaryOpReturnStatementsVisitor(localVariableMakerSpy([])),
  );
  assert.equal(namedStatements.size(), 2);

  const synthetic = new GenericLocalVariable(3, 0, new GenericType("U"), null);
  const left = new ClassFileLocalVariableReferenceExpression(1, 1, synthetic);
  const returned = new ClassFileLocalVariableReferenceExpression(2, 2, synthetic);
  new ClassFileLocalVariableReferenceExpression(3, 3, synthetic);
  const referencedStatements = new Statements(
    new ExpressionStatement(
      new BinaryOperatorExpression(
        1,
        PrimitiveType.TYPE_INT,
        left,
        "=",
        new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1),
        16,
      ),
    ),
    new ReturnExpressionStatement(2, returned),
  );

  referencedStatements.accept(
    new RemoveBinaryOpReturnStatementsVisitor(localVariableMakerSpy([])),
  );
  assert.equal(referencedStatements.size(), 2);
});

test("RemoveFinallyStatementsVisitor strips copied finally tails from try and catch and clears resource-finally state", () => {
  const tryReturn = new ReturnExpressionStatement(
    30,
    new IntegerConstantExpression(30, PrimitiveType.TYPE_INT, 1),
  );
  const catchReturn = new ReturnExpressionStatement(
    40,
    new IntegerConstantExpression(40, PrimitiveType.TYPE_INT, 2),
  );
  const tryStatements = new Statements(
    new ExpressionStatement(new BooleanExpression(10, true)),
    new ExpressionStatement(new BooleanExpression(20, true)),
    tryReturn,
  );
  const catchStatements = new Statements(
    new ExpressionStatement(new BooleanExpression(11, true)),
    new ExpressionStatement(new BooleanExpression(21, true)),
    catchReturn,
  );
  const catches = new DefaultList<TryStatementCatchClause | null>(
    new TryStatementCatchClause(11, null, "e", catchStatements),
  );
  const resources = new DefaultList<TryStatementResource | null>();
  const finallyStatements = new Statements(
    new ExpressionStatement(new BooleanExpression(20, true)),
  );
  const tryStatement = new ClassFileTryStatement(
    resources,
    tryStatements,
    catches,
    finallyStatements,
    false,
    false,
  );
  const visitor = new RemoveFinallyStatementsVisitor(localVariableMakerSpy([]));
  visitor.init();

  new Statements(tryStatement).accept(visitor);

  assert.deepEqual([...tryStatements], [tryStatements.getFirst(), tryReturn]);
  assert.deepEqual([...catchStatements], [catchStatements.getFirst(), catchReturn]);
  assert.equal(tryStatement.getFinallyStatements(), null);
});

test("RemoveFinallyStatementsVisitor preserves copied tails before throw and infinite loops", () => {
  const throwTail = new ExpressionStatement(new BooleanExpression(20, true));
  const throwStatements = new Statements(
    throwTail,
    new ThrowStatement(
      new IntegerConstantExpression(30, PrimitiveType.TYPE_INT, 1),
    ),
  );
  const throwTry = new ClassFileTryStatement(
    throwStatements,
    null,
    new Statements(new ExpressionStatement(new BooleanExpression(20, true))),
    false,
    false,
  );
  const visitor = new RemoveFinallyStatementsVisitor(localVariableMakerSpy([]));
  visitor.init();
  new Statements(throwTry).accept(visitor);
  assert.equal(throwStatements.size(), 2);
  assert.equal(throwStatements.getFirst(), throwTail);

  const loopTail = new ExpressionStatement(new BooleanExpression(40, true));
  const loop = new WhileStatement(BooleanExpression.TRUE, new Statements());
  const loopStatements = new Statements(loopTail, loop);
  const loopTry = new ClassFileTryStatement(
    loopStatements,
    null,
    new Statements(new ExpressionStatement(new BooleanExpression(40, true))),
    false,
    false,
  );
  visitor.init();
  new Statements(loopTry).accept(visitor);
  assert.equal(loopStatements.size(), 2);
  assert.equal(loopStatements.getFirst(), loopTail);
  assert.equal(loopStatements.getLast(), loop);
});

test("UpdateIntegerConstantTypeVisitor converts conditions, exact boxed extrema, long values, and mutable integer types", () => {
  const condition = new IntegerConstantExpression(
    7,
    PrimitiveType.MAYBE_BOOLEAN_TYPE,
    1,
  );
  const ifStatement = new IfStatement(condition, new Statements());
  ifStatement.accept(new UpdateIntegerConstantTypeVisitor(PrimitiveType.TYPE_VOID));
  assert.ok(ifStatement.getCondition() instanceof BooleanExpression);
  assert.equal((ifStatement.getCondition() as BooleanExpression).isTrue(), true);

  const byteMinimum = new ReturnExpressionStatement(
    new IntegerConstantExpression(9, PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE, -128),
  );
  byteMinimum.accept(new UpdateIntegerConstantTypeVisitor(PrimitiveType.TYPE_BYTE));
  assert.ok(byteMinimum.getExpression() instanceof FieldReferenceExpression);
  assert.equal(byteMinimum.getExpression().getInternalTypeName(), "java/lang/Byte");
  assert.equal(byteMinimum.getExpression().getName(), "MIN_VALUE");

  const ordinary = new IntegerConstantExpression(
    10,
    PrimitiveType.MAYBE_BYTE_TYPE,
    5,
  );
  const ordinaryReturn = new ReturnExpressionStatement(ordinary);
  ordinaryReturn.accept(
    new UpdateIntegerConstantTypeVisitor(PrimitiveType.TYPE_BYTE),
  );
  assert.equal(ordinaryReturn.getExpression(), ordinary);
  assert.equal(ordinary.getType(), PrimitiveType.TYPE_BYTE);

  const longReturn = new ReturnExpressionStatement(
    new IntegerConstantExpression(11, PrimitiveType.TYPE_INT, -3),
  );
  longReturn.accept(new UpdateIntegerConstantTypeVisitor(PrimitiveType.TYPE_LONG));
  assert.ok(longReturn.getExpression() instanceof LongConstantExpression);
  assert.equal(longReturn.getExpression().getLongValue(), -3n);
});

test("UpdateIntegerConstantTypeVisitor rewrites primitive ternaries in place and inserts byte parameter casts", () => {
  const ternary = new TernaryOperatorExpression(
    PrimitiveType.TYPE_INT,
    new IntegerConstantExpression(1, PrimitiveType.MAYBE_BOOLEAN_TYPE, 0),
    new IntegerConstantExpression(2, PrimitiveType.MAYBE_BYTE_TYPE, 3),
    new IntegerConstantExpression(3, PrimitiveType.MAYBE_BYTE_TYPE, 4),
  );
  const result = new ReturnExpressionStatement(ternary);
  result.accept(new UpdateIntegerConstantTypeVisitor(PrimitiveType.TYPE_BYTE));
  assert.equal(result.getExpression(), ternary);
  assert.equal(ternary.getType(), PrimitiveType.TYPE_BYTE);
  assert.ok(ternary.getCondition() instanceof BooleanExpression);
  assert.equal(ternary.getTrueExpression().getType(), PrimitiveType.TYPE_BYTE);
  assert.equal(ternary.getFalseExpression().getType(), PrimitiveType.TYPE_BYTE);

  class ExposedVisitor extends UpdateIntegerConstantTypeVisitor {
    public update(types: PrimitiveType, expression: IntegerConstantExpression) {
      return this.updateExpressions(types, expression);
    }
  }
  const parameter = new IntegerConstantExpression(
    5,
    PrimitiveType.MAYBE_BYTE_TYPE,
    7,
  );
  const updated = new ExposedVisitor(PrimitiveType.TYPE_VOID).update(
    PrimitiveType.TYPE_BYTE,
    parameter,
  );
  assert.ok(updated instanceof CastExpression);
  assert.equal(updated.getExpression(), parameter);
  assert.equal(updated.getType(), PrimitiveType.TYPE_BYTE);
});

test("RemoveBinaryOpReturnStatementsVisitor preserves null-right partial mutation timing", () => {
  const variable = new GenericLocalVariable(4, 0, new GenericType("V"), null);
  const left = new ClassFileLocalVariableReferenceExpression(8, 20, variable);
  const returnedReference = new ClassFileLocalVariableReferenceExpression(
    12,
    21,
    variable,
  );
  const assignment = new BinaryOperatorExpression(
    8,
    PrimitiveType.TYPE_INT,
    left,
    "=",
    null as never,
    16,
  );
  const result = new ReturnExpressionStatement(12, returnedReference);
  const statements = new Statements(
    new ExpressionStatement(assignment),
    result,
  );
  const removed: unknown[] = [];

  assert.throws(
    () =>
      statements.accept(
        new RemoveBinaryOpReturnStatementsVisitor(
          localVariableMakerSpy(removed),
        ),
      ),
    { name: "NullPointerException" },
  );
  assert.equal(statements.size(), 1);
  assert.equal(statements.getFirst(), result);
  assert.equal(result.getExpression(), null);
  assert.deepEqual(removed, []);
});

test("RemoveBinaryOpReturnStatementsVisitor fails on a null maker after statement and return mutation", () => {
  const variable = new GenericLocalVariable(5, 0, new GenericType("W"), null);
  const left = new ClassFileLocalVariableReferenceExpression(8, 20, variable);
  const returnedReference = new ClassFileLocalVariableReferenceExpression(
    12,
    21,
    variable,
  );
  const value = new IntegerConstantExpression(5, PrimitiveType.TYPE_INT, 42);
  const assignment = new BinaryOperatorExpression(
    8,
    PrimitiveType.TYPE_INT,
    left,
    "=",
    value,
    16,
  );
  const result = new ReturnExpressionStatement(12, returnedReference);
  const statements = new Statements(
    new ExpressionStatement(assignment),
    result,
  );

  assert.throws(
    () =>
      statements.accept(
        new RemoveBinaryOpReturnStatementsVisitor(null as never),
      ),
    { name: "NullPointerException" },
  );
  assert.equal(statements.size(), 1);
  assert.equal(result.getExpression(), value);
  assert.equal(result.getLineNumber(), 5);
});
