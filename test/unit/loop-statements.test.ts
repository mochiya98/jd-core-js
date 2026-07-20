import assert from "node:assert/strict";
import test from "node:test";

import { LocalVariableDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclaration.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { DoWhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/DoWhileStatement.ts";
import { ForEachStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForEachStatement.ts";
import { ForStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";

class NamedLocalVariableDeclaration extends LocalVariableDeclaration {
  public override toString(): string {
    return "declaration";
  }
}

class TrackingVisitor extends AbstractNopStatementVisitor {
  public readonly calls: string[] = [];

  public override visitDoWhileStatement(_statement: DoWhileStatement): void {
    this.calls.push("doWhile");
  }

  public override visitForEachStatement(_statement: ForEachStatement): void {
    this.calls.push("forEach");
  }

  public override visitForStatement(_statement: ForStatement): void {
    this.calls.push("for");
  }

  public override visitWhileStatement(_statement: WhileStatement): void {
    this.calls.push("while");
  }
}

function assertSingleStatement(statement: Statement): void {
  const iterator = statement.iterator();
  assert.equal(statement.size(), 1);
  assert.equal(statement.getFirst(), statement);
  assert.equal(statement.getLast(), statement);
  assert.equal(iterator.next(), statement);
  assert.equal(iterator.hasNext(), false);
}

test("do-while and while statements preserve condition, body, nulls, and predicate asymmetry", () => {
  const condition = new BooleanExpression(11, true);
  const replacementCondition = new BooleanExpression(12, false);
  const body = new Statements();
  const doWhile = new DoWhileStatement(condition, body);
  const whileStatement = new WhileStatement(condition, body);

  assert.equal(doWhile.getCondition(), condition);
  assert.equal(doWhile.getStatements(), body);
  assert.equal(doWhile.isWhileStatement(), false);
  assertSingleStatement(doWhile);

  assert.equal(whileStatement.getCondition(), condition);
  assert.equal(whileStatement.getStatements(), body);
  assert.equal(whileStatement.isWhileStatement(), true);
  assertSingleStatement(whileStatement);

  body.add(ReturnStatement.RETURN);
  doWhile.setCondition(replacementCondition);
  whileStatement.setCondition(replacementCondition);
  assert.equal(doWhile.getCondition(), replacementCondition);
  assert.equal(whileStatement.getCondition(), replacementCondition);
  assert.equal(doWhile.getStatements().size(), 1);
  assert.equal(whileStatement.getStatements().size(), 1);

  const nullDoWhile = new DoWhileStatement(null, null);
  nullDoWhile.setCondition(null);
  assert.equal(nullDoWhile.getCondition(), null);
  assert.equal(nullDoWhile.getStatements(), null);

  const nullWhile = new WhileStatement(null, null);
  nullWhile.setCondition(null);
  assert.equal(nullWhile.getCondition(), null);
  assert.equal(nullWhile.getStatements(), null);
});

test("for-each statements retain type, name, expression, body, and mutations", () => {
  const expression = new BooleanExpression(21, true);
  const replacementExpression = new BooleanExpression(22, false);
  const body = new Statements();
  const statement = new ForEachStatement(
    PrimitiveType.TYPE_INT,
    "item",
    expression,
    body,
  );

  assert.equal(statement.getType(), PrimitiveType.TYPE_INT);
  assert.equal(statement.getName(), "item");
  assert.equal(statement.getExpression(), expression);
  assert.equal(statement.getStatements(), body);
  assert.equal(statement.isForStatement(), false);
  assert.equal(statement.isWhileStatement(), false);
  assertSingleStatement(statement);

  body.add(ReturnStatement.RETURN);
  statement.setExpression(replacementExpression);
  assert.equal(statement.getExpression(), replacementExpression);
  assert.equal(statement.getStatements().size(), 1);

  const nullStatement = new ForEachStatement(null, null, null, null);
  nullStatement.setExpression(null);
  assert.equal(nullStatement.getType(), null);
  assert.equal(nullStatement.getName(), null);
  assert.equal(nullStatement.getExpression(), null);
  assert.equal(nullStatement.getStatements(), null);
});

test("for statements preserve both constructor forms, alternate null fields, setters, text, and false base predicate", () => {
  const condition = new BooleanExpression(31, true);
  const replacementCondition = new BooleanExpression(32, false);
  const init = new Expressions(new BooleanExpression(33, true));
  const replacementInit = new Expressions(new BooleanExpression(34, false));
  const update = new Expressions(new BooleanExpression(35, false));
  const replacementUpdate = new Expressions(new BooleanExpression(36, true));
  const body = new Statements();
  const declaration = new NamedLocalVariableDeclaration(
    PrimitiveType.TYPE_INT,
    new LocalVariableDeclarator("i"),
  );

  const declarationForm = new ForStatement(
    declaration,
    condition,
    update,
    body,
  );
  assert.equal(declarationForm.getDeclaration(), declaration);
  assert.equal(declarationForm.getInit(), null);
  assert.equal(declarationForm.getCondition(), condition);
  assert.equal(declarationForm.getUpdate(), update);
  assert.equal(declarationForm.getStatements(), body);
  assert.equal(declarationForm.isForStatement(), false);
  assert.equal(
    declarationForm.toString(),
    "ForStatement{declaration or null; BooleanExpression{true}; [BooleanExpression{false}]}",
  );
  assertSingleStatement(declarationForm);

  const initForm = new ForStatement(init, condition, update, body);
  assert.equal(initForm.getDeclaration(), null);
  assert.equal(initForm.getInit(), init);
  assert.equal(
    initForm.toString(),
    "ForStatement{null or [BooleanExpression{true}]; BooleanExpression{true}; [BooleanExpression{false}]}",
  );

  initForm.setDeclaration(declaration);
  initForm.setInit(replacementInit);
  initForm.setCondition(replacementCondition);
  initForm.setUpdate(replacementUpdate);
  assert.equal(initForm.getDeclaration(), declaration);
  assert.equal(initForm.getInit(), replacementInit);
  assert.equal(initForm.getCondition(), replacementCondition);
  assert.equal(initForm.getUpdate(), replacementUpdate);

  const nullDeclarationForm = new ForStatement(null, null, null, null);
  nullDeclarationForm.setDeclaration(null);
  nullDeclarationForm.setInit(null);
  nullDeclarationForm.setCondition(null);
  nullDeclarationForm.setUpdate(null);
  assert.equal(nullDeclarationForm.getDeclaration(), null);
  assert.equal(nullDeclarationForm.getInit(), null);
  assert.equal(nullDeclarationForm.getCondition(), null);
  assert.equal(nullDeclarationForm.getUpdate(), null);
  assert.equal(nullDeclarationForm.getStatements(), null);
  assert.equal(
    nullDeclarationForm.toString(),
    "ForStatement{null or null; null; null}",
  );
});

test("loop statements dispatch to distinct named visitor methods", () => {
  const visitor = new TrackingVisitor();
  const condition = new BooleanExpression(41, true);
  const body = new Statements();

  new DoWhileStatement(condition, body).accept(visitor);
  new ForEachStatement(PrimitiveType.TYPE_INT, "item", condition, body).accept(
    visitor,
  );
  new ForStatement(null, condition, null, body).accept(visitor);
  new WhileStatement(condition, body).accept(visitor);

  assert.deepEqual(visitor.calls, ["doWhile", "forEach", "for", "while"]);
});
