import assert from "node:assert/strict";
import test from "node:test";

import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { ForEachStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForEachStatement.ts";
import { ForStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForStatement.ts";
import { LocalVariableDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclaration.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ClassFileForEachStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileForEachStatement.ts";
import { ClassFileForStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileForStatement.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";

class NamedDeclaration extends LocalVariableDeclaration {
  public constructor() {
    super(null, null);
  }

  public override toString(): string {
    return "NamedDeclaration";
  }
}

class InspectableClassFileForEachStatement extends ClassFileForEachStatement {
  public getLocalVariableForTest(): GenericLocalVariable {
    return this.localVariable as GenericLocalVariable;
  }
}

class TrackingVisitor extends AbstractNopStatementVisitor {
  public forStatements: ForStatement[] = [];
  public forEachStatements: ForEachStatement[] = [];

  public override visitForStatement(statement: ForStatement): void {
    this.forStatements.push(statement);
  }

  public override visitForEachStatement(statement: ForEachStatement): void {
    this.forEachStatements.push(statement);
  }
}

test("ClassFileForStatement preserves offsets, loop state, declaration mutation, text, and dispatch", () => {
  const init = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1);
  const condition = new IntegerConstantExpression(PrimitiveType.TYPE_BOOLEAN, 1);
  const update = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 2);
  const body = BreakStatement.BREAK;
  const statement = new ClassFileForStatement(
    0x1_0000_0001,
    0xffff_ffff,
    init,
    condition,
    update,
    body,
  );
  const visitor = new TrackingVisitor();

  assert.equal(statement.getFromOffset(), 1);
  assert.equal(statement.getToOffset(), -1);
  assert.equal(statement.getInit(), init);
  assert.equal(statement.getCondition(), condition);
  assert.equal(statement.getUpdate(), update);
  assert.equal(statement.getStatements(), body);
  assert.equal(statement.getDeclaration(), null);
  assert.equal(statement.isForStatement(), true);
  assert.equal(
    statement.toString(),
    `ClassFileForStatement{${init}; ${condition}; ${update}}`,
  );

  const declaration = new NamedDeclaration();
  statement.setDeclaration(declaration);
  statement.setInit(null);

  assert.equal(statement.getDeclaration(), declaration);
  assert.equal(statement.getInit(), null);
  assert.equal(
    statement.toString(),
    `ClassFileForStatement{NamedDeclaration; ${condition}; ${update}}`,
  );

  statement.accept(visitor);
  assert.deepEqual(visitor.forStatements, [statement]);
});

test("ClassFileForStatement preserves Java null rendering", () => {
  const statement = new ClassFileForStatement(0, 0, null, null, null, null);

  assert.equal(
    statement.toString(),
    "ClassFileForStatement{null; null; null}",
  );
});

test("ClassFileForEachStatement captures type, delegates the live name, retains identity, and dispatches", () => {
  const initialType = new GenericType("T");
  const replacementType = new GenericType("U");
  const localVariable = new GenericLocalVariable(3, 7, initialType, "item");
  const expression = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 4);
  const body = BreakStatement.BREAK;
  const statement = new InspectableClassFileForEachStatement(
    localVariable,
    expression,
    body,
  );
  const visitor = new TrackingVisitor();

  assert.equal(statement.getLocalVariableForTest(), localVariable);
  assert.equal(statement.getType(), initialType);
  assert.equal(statement.getName(), "item");
  assert.equal(statement.getExpression(), expression);
  assert.equal(statement.getStatements(), body);
  assert.equal(
    statement.toString(),
    `ClassFileForEachStatement{${initialType} item : ${expression}}`,
  );

  localVariable.setType(replacementType);
  localVariable.setName("renamed");

  assert.equal(statement.getType(), initialType);
  assert.equal(statement.getName(), "renamed");
  assert.equal(
    statement.toString(),
    `ClassFileForEachStatement{${initialType} renamed : ${expression}}`,
  );

  statement.accept(visitor);
  assert.deepEqual(visitor.forEachStatements, [statement]);
});

test("ClassFileForEachStatement fails at the Java constructor dereference for a null local variable", () => {
  assert.throws(
    () => new ClassFileForEachStatement(null, null, null),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
});
