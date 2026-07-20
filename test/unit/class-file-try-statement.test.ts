import assert from "node:assert/strict";
import test from "node:test";

import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import {
  TryStatement,
  TryStatementCatchClause,
  TryStatementResource,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import {
  ClassFileTryStatement,
  ClassFileTryStatementCatchClause,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileTryStatement.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";

class InspectableClassFileTryStatement extends ClassFileTryStatement {
  public getResourcesForTest(): DefaultList<TryStatementResource | null> | null {
    return this.resources;
  }
}

class InspectableCatchClause extends ClassFileTryStatementCatchClause {
  public getStoredNameForTest(): string | null {
    return this.name;
  }
}

test("ClassFileTryStatement preserves constructor ownership, flags, and resource accumulation", () => {
  const tryStatements = BreakStatement.BREAK;
  const finallyStatements = ContinueStatement.CONTINUE;
  const catchClause = new TryStatementCatchClause(
    1,
    ObjectType.TYPE_EXCEPTION,
    "caught",
    ReturnStatement.RETURN,
  );
  const catchClauses = new DefaultList<TryStatementCatchClause | null>(
    catchClause,
    null,
  );
  const statement = new InspectableClassFileTryStatement(
    tryStatements,
    catchClauses,
    finallyStatements,
    true,
    false,
  );

  assert.equal(statement.getResourcesForTest(), null);
  assert.equal(statement.getTryStatements(), tryStatements);
  assert.equal(statement.getCatchClauses(), catchClauses);
  assert.equal(statement.getFinallyStatements(), finallyStatements);
  assert.equal(statement.isJsr(), true);
  assert.equal(statement.isEclipse(), false);
  assert.equal(statement.isTryStatement(), true);

  statement.addResources(null);
  assert.equal(statement.getResourcesForTest(), null);

  const firstResource = new TryStatementResource(
    ObjectType.TYPE_OBJECT,
    "first",
    null,
  );
  const adopted = new DefaultList<TryStatementResource | null>(
    firstResource,
    null,
  );
  statement.addResources(adopted);

  assert.equal(statement.getResourcesForTest(), adopted);
  assert.deepEqual(statement.getResourcesForTest()?.toArray(), [
    firstResource,
    null,
  ]);

  const secondResource = new TryStatementResource(
    ObjectType.TYPE_STRING,
    "second",
    null,
  );
  const appended = new DefaultList<TryStatementResource | null>(
    secondResource,
  );
  statement.addResources(appended);

  assert.equal(statement.getResourcesForTest(), adopted);
  assert.deepEqual(statement.getResourcesForTest()?.toArray(), [
    firstResource,
    null,
    secondResource,
  ]);
});

test("ClassFileTryStatement preserves the resource constructor list identity and both boolean flags", () => {
  const resources = new DefaultList<TryStatementResource | null>();
  const statement = new InspectableClassFileTryStatement(
    resources,
    null,
    null,
    null,
    false,
    true,
  );

  assert.equal(statement.getResourcesForTest(), resources);
  assert.equal(statement.getTryStatements(), null);
  assert.equal(statement.getCatchClauses(), null);
  assert.equal(statement.getFinallyStatements(), null);
  assert.equal(statement.isJsr(), false);
  assert.equal(statement.isEclipse(), true);
});

test("ClassFileTryStatement.CatchClause retains the local variable and delegates live name reads", () => {
  const type = ObjectType.TYPE_RUNTIME_EXCEPTION;
  const localVariable = new GenericLocalVariable(
    3,
    7,
    new GenericType("T"),
    "initial",
  );
  const statements = BreakStatement.BREAK;
  const catchClause = new InspectableCatchClause(
    0xffff_ffff,
    type,
    localVariable,
    statements,
  );

  assert.equal(ClassFileTryStatement.Resource, TryStatementResource);
  assert.equal(ClassFileTryStatement.CatchClause, ClassFileTryStatementCatchClause);
  assert.ok(catchClause instanceof TryStatement.CatchClause);
  assert.ok(catchClause instanceof TryStatementCatchClause);
  assert.equal(catchClause.getLineNumber(), -1);
  assert.equal(catchClause.getType(), type);
  assert.equal(catchClause.getOtherTypes(), null);
  assert.equal(catchClause.getStatements(), statements);
  assert.equal(catchClause.getLocalVariable(), localVariable);
  assert.equal(catchClause.getStoredNameForTest(), null);
  assert.equal(catchClause.getName(), "initial");

  localVariable.setName("renamed");
  assert.equal(catchClause.getName(), "renamed");
});

test("ClassFileTryStatement.CatchClause accepts Java null and fails only when the delegated name is read", () => {
  const catchClause = new ClassFileTryStatementCatchClause(
    0,
    null,
    null,
    null,
  );

  assert.equal(catchClause.getLocalVariable(), null);
  assert.equal(catchClause.getType(), null);
  assert.equal(catchClause.getStatements(), null);
  assert.throws(
    () => catchClause.getName(),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
});

