import assert from "node:assert/strict";
import test from "node:test";

import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { IfElseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfElseStatement.ts";
import { IfStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";

class RecordingVisitor extends AbstractNopStatementVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitIfStatement(statement: IfStatement): void {
    this.calls.push(["if", statement]);
  }

  public override visitIfElseStatement(statement: IfElseStatement): void {
    this.calls.push(["ifElse", statement]);
  }
}

function assertSingleNode(statement: Statement): void {
  const iterator = statement.iterator();

  assert.equal(statement.size(), 1);
  assert.equal(statement.getFirst(), statement);
  assert.equal(statement.getLast(), statement);
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), statement);
  assert.equal(iterator.hasNext(), false);
}

test("conditional statements preserve condition and branch identity, mutation, predicates, and inherited defaults", () => {
  const condition = new BooleanExpression(11, true);
  const replacementCondition = new BooleanExpression(12, false);
  const ifBody = new Statements();
  const ifStatement = new IfStatement(condition, ifBody);

  assert.equal(ifStatement.getCondition(), condition);
  assert.equal(ifStatement.getStatements(), ifBody);
  ifBody.add(ReturnStatement.RETURN);
  assert.equal(ifStatement.getStatements().size(), 1);
  ifStatement.setCondition(replacementCondition);
  assert.equal(ifStatement.getCondition(), replacementCondition);
  assert.equal(ifStatement.getElseStatements(), NoStatement.NO_STATEMENT);
  assert.equal(ifStatement.isIfStatement(), true);
  assert.equal(ifStatement.isIfElseStatement(), false);
  assert.equal(ifStatement.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assertSingleNode(ifStatement);

  const thenBody = new Statements();
  const elseBody = new Statements();
  const ifElseStatement = new IfElseStatement(condition, thenBody, elseBody);

  assert.equal(ifElseStatement.getCondition(), condition);
  assert.equal(ifElseStatement.getStatements(), thenBody);
  assert.equal(ifElseStatement.getElseStatements(), elseBody);
  thenBody.add(ReturnStatement.RETURN);
  elseBody.add(ReturnStatement.RETURN);
  assert.equal(ifElseStatement.getStatements().size(), 1);
  assert.equal(ifElseStatement.getElseStatements().size(), 1);
  ifElseStatement.setCondition(replacementCondition);
  assert.equal(ifElseStatement.getCondition(), replacementCondition);
  assert.equal(ifElseStatement.isIfStatement(), true);
  assert.equal(ifElseStatement.isIfElseStatement(), true);
  assert.equal(ifElseStatement.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assertSingleNode(ifElseStatement);
});

test("conditional statements retain Java-null collaborator state", () => {
  const ifStatement = new IfStatement(null, null);

  assert.equal(ifStatement.getCondition(), null);
  assert.equal(ifStatement.getStatements(), null);
  ifStatement.setCondition(null);
  assert.equal(ifStatement.getCondition(), null);
  assert.equal(ifStatement.getElseStatements(), NoStatement.NO_STATEMENT);

  const ifElseStatement = new IfElseStatement(null, null, null);

  assert.equal(ifElseStatement.getCondition(), null);
  assert.equal(ifElseStatement.getStatements(), null);
  assert.equal(ifElseStatement.getElseStatements(), null);
  ifElseStatement.setCondition(null);
  assert.equal(ifElseStatement.getCondition(), null);
  assert.equal(ifElseStatement.isIfStatement(), true);
  assert.equal(ifElseStatement.isIfElseStatement(), true);
});

test("conditional statements dispatch to distinct visitor methods", () => {
  const condition = new BooleanExpression(3, true);
  const ifStatement = new IfStatement(condition, ReturnStatement.RETURN);
  const ifElseStatement = new IfElseStatement(
    condition,
    ReturnStatement.RETURN,
    ReturnStatement.RETURN,
  );
  const visitor = new RecordingVisitor();

  ifStatement.accept(visitor);
  ifElseStatement.accept(visitor);

  assert.deepEqual(visitor.calls, [
    ["if", ifStatement],
    ["ifElse", ifElseStatement],
  ]);
});
