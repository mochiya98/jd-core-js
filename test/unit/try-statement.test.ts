import assert from "node:assert/strict";
import test from "node:test";

import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import {
  TryStatement,
  TryStatementCatchClause,
  TryStatementResource,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";

class TrackingVisitor extends AbstractNopStatementVisitor {
  public readonly calls: string[] = [];

  public override visitTryStatement(_statement: TryStatement): void {
    this.calls.push("try");
  }

  public override visitTryStatementResource(
    _statement: TryStatementResource,
  ): void {
    this.calls.push("resource");
  }

  public override visitTryStatementCatchClause(
    _statement: TryStatementCatchClause,
  ): void {
    this.calls.push("catch");
  }
}

function assertSingleStatement(statement: Statement): void {
  assert.equal(statement.isList(), false);
  assert.equal(statement.size(), 1);
  assert.equal(statement.getFirst(), statement);
  assert.equal(statement.getLast(), statement);
  assert.equal(statement.iterator().next(), statement);
}

function assertOnlyTryPredicate(statement: Statement, expected: boolean): void {
  const values = [
    statement.isBreakStatement(),
    statement.isContinueStatement(),
    statement.isExpressionStatement(),
    statement.isForStatement(),
    statement.isIfStatement(),
    statement.isIfElseStatement(),
    statement.isLabelStatement(),
    statement.isLambdaExpressionStatement(),
    statement.isLocalVariableDeclarationStatement(),
    statement.isMonitorEnterStatement(),
    statement.isMonitorExitStatement(),
    statement.isReturnStatement(),
    statement.isReturnExpressionStatement(),
    statement.isStatements(),
    statement.isSwitchStatement(),
    statement.isSwitchStatementLabelBlock(),
    statement.isSwitchStatementMultiLabelsBlock(),
    statement.isThrowStatement(),
    statement.isTryStatement(),
    statement.isWhileStatement(),
  ];

  assert.deepEqual(values, [
    false, false, false, false, false, false, false, false, false, false,
    false, false, false, false, false, false, false, false, expected, false,
  ]);
}

test("TryStatement preserves both constructors, collection identity, mutation, and defaults", () => {
  assert.equal(TryStatement.Resource, TryStatementResource);
  assert.equal(TryStatement.CatchClause, TryStatementCatchClause);

  const tryStatements = new Statements(ReturnStatement.RETURN);
  const replacementTryStatements = new Statements();
  const finallyStatements = new Statements();
  const replacementFinallyStatements = new Statements(ReturnStatement.RETURN);
  const catchClause = new TryStatement.CatchClause(
    -9,
    ObjectType.TYPE_EXCEPTION,
    "exception",
    ReturnStatement.RETURN,
  );
  const catchClauses = new DefaultList<TryStatementCatchClause | null>(catchClause);
  const plainTry = new TryStatement(
    tryStatements,
    catchClauses,
    finallyStatements,
  );

  assert.equal(plainTry.getResources(), null);
  assert.equal(plainTry.getTryStatements(), tryStatements);
  assert.equal(plainTry.getCatchClauses(), catchClauses);
  assert.equal(plainTry.getFinallyStatements(), finallyStatements);
  plainTry.setTryStatements(replacementTryStatements);
  plainTry.setFinallyStatements(replacementFinallyStatements);
  catchClauses.add(null);
  assert.equal(plainTry.getTryStatements(), replacementTryStatements);
  assert.equal(plainTry.getFinallyStatements(), replacementFinallyStatements);
  assert.equal(plainTry.getCatchClauses().size(), 2);
  assert.equal(plainTry.getCatchClauses().get(1), null);
  assertOnlyTryPredicate(plainTry, true);
  assertSingleStatement(plainTry);
  assert.equal(plainTry.getExpression(), NoExpression.NO_EXPRESSION);
  assert.equal(plainTry.getStatements(), NoStatement.NO_STATEMENT);

  const resource = new TryStatement.Resource(
    ObjectType.TYPE_EXCEPTION,
    "resource",
    BooleanExpression.TRUE,
  );
  const resources = new DefaultList<TryStatementResource | null>(resource);
  const resourceTry = new TryStatement(
    resources,
    tryStatements,
    catchClauses,
    finallyStatements,
  );
  resources.add(null);
  assert.equal(resourceTry.getResources(), resources);
  assert.equal(resourceTry.getResources().size(), 2);
  assert.equal(resourceTry.getResources().get(1), null);

  const nullTry = new TryStatement(null, null, null, null);
  nullTry.setTryStatements(null);
  nullTry.setFinallyStatements(null);
  assert.equal(nullTry.getResources(), null);
  assert.equal(nullTry.getTryStatements(), null);
  assert.equal(nullTry.getCatchClauses(), null);
  assert.equal(nullTry.getFinallyStatements(), null);
});

test("try resources and catch clauses preserve Java nulls, signed ints, lazy lists, and mutation", () => {
  const expression = new BooleanExpression(12, true);
  const replacementExpression = new BooleanExpression(13, false);
  const resource = new TryStatement.Resource(
    ObjectType.TYPE_EXCEPTION,
    "resource",
    expression,
  );

  assert.equal(resource.getType(), ObjectType.TYPE_EXCEPTION);
  assert.equal(resource.getName(), "resource");
  assert.equal(resource.getExpression(), expression);
  resource.setExpression(replacementExpression);
  assert.equal(resource.getExpression(), replacementExpression);
  assertOnlyTryPredicate(resource, false);
  assertSingleStatement(resource);
  assert.equal(resource.getStatements(), NoStatement.NO_STATEMENT);

  const nullResource = new TryStatement.Resource(null, null, null);
  nullResource.setExpression(null);
  assert.equal(nullResource.getType(), null);
  assert.equal(nullResource.getName(), null);
  assert.equal(nullResource.getExpression(), null);

  const statements = new Statements(ReturnStatement.RETURN);
  const catchClause = new TryStatement.CatchClause(
    0x1_0000_0001,
    ObjectType.TYPE_EXCEPTION,
    "exception",
    statements,
  );
  assert.equal(catchClause.getLineNumber(), 1);
  assert.equal(catchClause.getType(), ObjectType.TYPE_EXCEPTION);
  assert.equal(catchClause.getOtherTypes(), null);
  assert.equal(catchClause.getName(), "exception");
  assert.equal(catchClause.getStatements(), statements);
  catchClause.addType(ObjectType.TYPE_RUNTIME_EXCEPTION);
  const otherTypes = catchClause.getOtherTypes();
  assert.equal(otherTypes.size(), 1);
  assert.equal(otherTypes.getFirst(), ObjectType.TYPE_RUNTIME_EXCEPTION);
  catchClause.addType(null);
  assert.equal(catchClause.getOtherTypes(), otherTypes);
  assert.equal(otherTypes.size(), 2);
  assert.equal(otherTypes.get(1), null);
  assertOnlyTryPredicate(catchClause, false);
  assertSingleStatement(catchClause);
  assert.equal(catchClause.getExpression(), NoExpression.NO_EXPRESSION);

  const nullCatchClause = new TryStatement.CatchClause(-1, null, null, null);
  assert.equal(nullCatchClause.getLineNumber(), -1);
  assert.equal(nullCatchClause.getType(), null);
  assert.equal(nullCatchClause.getOtherTypes(), null);
  assert.equal(nullCatchClause.getName(), null);
  assert.equal(nullCatchClause.getStatements(), null);
});

test("try statement family selects all three named visitor paths", () => {
  const resource = new TryStatement.Resource(
    ObjectType.TYPE_EXCEPTION,
    "resource",
    BooleanExpression.TRUE,
  );
  const catchClause = new TryStatement.CatchClause(
    3,
    ObjectType.TYPE_EXCEPTION,
    "exception",
    ReturnStatement.RETURN,
  );
  const statement = new TryStatement(
    new DefaultList<TryStatementResource | null>(resource),
    ReturnStatement.RETURN,
    new DefaultList<TryStatementCatchClause | null>(catchClause),
    NoStatement.NO_STATEMENT,
  );
  const visitor = new TrackingVisitor();

  statement.accept(visitor);
  resource.accept(visitor);
  catchClause.accept(visitor);

  assert.deepEqual(visitor.calls, ["try", "resource", "catch"]);
});
