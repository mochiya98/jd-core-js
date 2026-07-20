import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import { LocalVariableDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclaration.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { LabelStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LabelStatement.ts";
import { LocalVariableDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { SynchronizedStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/SynchronizedStatement.ts";
import { TypeDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/TypeDeclarationStatement.ts";

class TrackingStatementVisitor extends AbstractNopStatementVisitor {
  public readonly calls: string[] = [];

  public override visitLabelStatement(_statement: LabelStatement): void {
    this.calls.push("label");
  }

  public override visitLocalVariableDeclarationStatement(
    _statement: LocalVariableDeclarationStatement,
  ): void {
    this.calls.push("local");
  }

  public override visitSynchronizedStatement(
    _statement: SynchronizedStatement,
  ): void {
    this.calls.push("synchronized");
  }

  public override visitTypeDeclarationStatement(
    _statement: TypeDeclarationStatement,
  ): void {
    this.calls.push("type");
  }
}

class TrackingDeclarationVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: string[] = [];

  public override visitLocalVariableDeclaration(
    _declaration: LocalVariableDeclaration,
  ): void {
    this.calls.push("declaration");
  }
}

class DualVisitor extends AbstractNopStatementVisitor {
  public readonly calls: string[] = [];

  public visitLocalVariableDeclaration(
    _declaration: LocalVariableDeclaration,
  ): void {
    this.calls.push("declaration");
  }

  public override visitLocalVariableDeclarationStatement(
    _statement: LocalVariableDeclarationStatement,
  ): void {
    this.calls.push("statement");
  }
}

function assertSingleStatement(statement: Statement): void {
  const iterator = statement.iterator();
  assert.equal(statement.isList(), false);
  assert.equal(statement.size(), 1);
  assert.equal(statement.getFirst(), statement);
  assert.equal(statement.getLast(), statement);
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), statement);
  assert.equal(iterator.hasNext(), false);
  assert.throws(iterator.next, { name: "NoSuchElementException" });
  assert.throws(iterator.remove, { name: "UnsupportedOperationException" });
  assert.throws(() => statement.getList(), {
    name: "UnsupportedOperationException",
  });
}

test("label statements preserve nullable collaborators, predicate, text, and statement defaults", () => {
  const body = ReturnStatement.RETURN;
  const statement = new LabelStatement("outer", body);

  assert.equal(statement.getLabel(), "outer");
  assert.equal(statement.getStatement(), body);
  assert.equal(statement.isLabelStatement(), true);
  assert.equal(statement.isWhileStatement(), false);
  assert.equal(statement.toString(), "LabelStatement{outer: ReturnStatement{}}");
  assertSingleStatement(statement);

  const nullStatement = new LabelStatement(null, null);
  assert.equal(nullStatement.getLabel(), null);
  assert.equal(nullStatement.getStatement(), null);
  assert.equal(nullStatement.toString(), "LabelStatement{null: null}");
});

test("synchronized statements retain monitor and body identity and source-declared mutation", () => {
  const monitor = new BooleanExpression(11, true);
  const replacement = new BooleanExpression(12, false);
  const body = new Statements(ReturnStatement.RETURN);
  const statement = new SynchronizedStatement(monitor, body);

  assert.equal(statement.getMonitor(), monitor);
  assert.equal(statement.getStatements(), body);
  body.add(ReturnStatement.RETURN);
  statement.setMonitor(replacement);
  assert.equal(statement.getMonitor(), replacement);
  assert.equal(statement.getStatements().size(), 2);
  assert.equal(statement.isLabelStatement(), false);
  assertSingleStatement(statement);

  const nullStatement = new SynchronizedStatement(null, null);
  nullStatement.setMonitor(null);
  assert.equal(nullStatement.getMonitor(), null);
  assert.equal(nullStatement.getStatements(), null);
});

test("local-variable declaration statements preserve declaration inheritance and statement defaults", () => {
  const firstDeclarator = new LocalVariableDeclarator("first");
  const replacementDeclarator = new LocalVariableDeclarator("replacement");
  const statement = new LocalVariableDeclarationStatement(
    PrimitiveType.TYPE_INT,
    firstDeclarator,
  );

  assert.equal(statement instanceof LocalVariableDeclaration, true);
  assert.equal(statement.getType(), PrimitiveType.TYPE_INT);
  assert.equal(statement.getLocalVariableDeclarators(), firstDeclarator);
  assert.equal(statement.isFinal(), false);
  statement.setFinal(true);
  statement.setLocalVariableDeclarators(replacementDeclarator);
  assert.equal(statement.isFinal(), true);
  assert.equal(statement.getLocalVariableDeclarators(), replacementDeclarator);
  assert.equal(statement.isLocalVariableDeclarationStatement(), true);
  assert.equal(statement.isLabelStatement(), false);
  assert.equal(statement.getExpression(), NoExpression.NO_EXPRESSION);
  assert.equal(statement.getStatements(), NoStatement.NO_STATEMENT);
  assert.equal(statement.getCatchClauses().size(), 0);
  assert.equal(
    statement.toString(),
    "LocalVariableDeclarationStatement{PrimitiveType{primitive=int} LocalVariableDeclarator{name=replacement, dimension0, variableInitializer=null}}",
  );
  assertSingleStatement(statement);

  const nullStatement = new LocalVariableDeclarationStatement(null, null);
  assert.equal(nullStatement.getType(), null);
  assert.equal(nullStatement.getLocalVariableDeclarators(), null);
  assert.equal(
    nullStatement.toString(),
    "LocalVariableDeclarationStatement{null null}",
  );
});

test("declaration-wrapper statements dispatch through all four statement paths and retain the declaration overload", () => {
  const local = new LocalVariableDeclarationStatement(
    PrimitiveType.TYPE_INT,
    new LocalVariableDeclarator("value"),
  );
  const typeDeclaration = new ClassDeclaration(
    0,
    "org/jd/core/test/Nested",
    "Nested",
    null,
  );
  const type = new TypeDeclarationStatement(typeDeclaration);
  const statementVisitor = new TrackingStatementVisitor();

  new LabelStatement("label", ReturnStatement.RETURN).accept(statementVisitor);
  local.accept(statementVisitor);
  new SynchronizedStatement(new BooleanExpression(21, true), null).accept(
    statementVisitor,
  );
  type.accept(statementVisitor);

  assert.deepEqual(statementVisitor.calls, [
    "label",
    "local",
    "synchronized",
    "type",
  ]);
  assert.equal(type.getTypeDeclaration(), typeDeclaration);
  assertSingleStatement(type);

  const nullType = new TypeDeclarationStatement(null);
  assert.equal(nullType.getTypeDeclaration(), null);

  const declarationVisitor = new TrackingDeclarationVisitor();
  local.accept(declarationVisitor);
  assert.deepEqual(declarationVisitor.calls, ["declaration"]);

  const dualVisitor = new DualVisitor();
  local.accept(dualVisitor);
  assert.deepEqual(dualVisitor.calls, ["statement"]);
});
