import assert from "node:assert/strict";
import test from "node:test";

import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import type { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import type { ConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { NewArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewArray.ts";
import type { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import type { AssertStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/AssertStatement.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import type { ForStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForStatement.ts";
import type { IfElseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfElseStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import type {
  TryStatement,
  TryStatementCatchClause,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { SingleLineStatementVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/SingleLineStatementVisitor.ts";

class ExposedSingleLineStatementVisitor extends SingleLineStatementVisitor {
  public state(): readonly [number, number, number] {
    return [this.minLineNumber, this.maxLineNumber, this.statementCount];
  }
}

class CountingBooleanExpression extends BooleanExpression {
  public visits = 0;

  public override accept(visitor: Parameters<BooleanExpression["accept"]>[0]): void {
    this.visits++;
    super.accept(visitor);
  }
}

class CountingExpressionStatement extends ExpressionStatement {
  public visits = 0;

  public override accept(visitor: Parameters<ExpressionStatement["accept"]>[0]): void {
    this.visits++;
    super.accept(visitor);
  }
}

function state(visitor: ExposedSingleLineStatementVisitor): string {
  return visitor.state().join(",");
}

function expressionWithLine(lineNumber: number): CountingBooleanExpression {
  return new CountingBooleanExpression(lineNumber, true);
}

test("init and list traversal preserve Java sentinel, endpoint, and classification rules", () => {
  const visitor = new ExposedSingleLineStatementVisitor();

  visitor.init();
  assert.equal(state(visitor), "-2,-1,0");
  assert.equal(visitor.isSingleLineStatement(), true);

  const first = new CountingExpressionStatement(expressionWithLine(-1));
  const middle = new CountingExpressionStatement(expressionWithLine(40));
  const last = new CountingExpressionStatement(expressionWithLine(-1));
  visitor.acceptListStatement(new DefaultList<Statement>([first, middle, last]));

  assert.equal(state(visitor), "-1,-1,3");
  assert.equal(visitor.isSingleLineStatement(), false);
  assert.deepEqual([first.visits, middle.visits, last.visits], [1, 0, 1]);

  visitor.init();
  visitor.acceptListStatement(
    new DefaultList<Statement>([
      new ExpressionStatement(expressionWithLine(7)),
      new ExpressionStatement(expressionWithLine(7)),
    ]),
  );
  assert.equal(state(visitor), "7,7,2");
  assert.equal(visitor.isSingleLineStatement(), true);

  visitor.init();
  visitor.acceptListStatement(new DefaultList<Statement>());
  assert.equal(state(visitor), "0,0,0");
  assert.equal(visitor.isSingleLineStatement(), true);

  visitor.init();
  visitor.safeAcceptListStatement(null);
  assert.equal(state(visitor), "0,0,0");
});

test("statement visitors preserve overwrite order, omitted branches, and duplicated for-condition logic", () => {
  const visitor = new ExposedSingleLineStatementVisitor();
  const condition = expressionWithLine(10);
  const message = expressionWithLine(12);
  const assertGetterCalls: string[] = [];

  visitor.init();
  visitor.visitAssertStatement({
    getCondition: () => {
      assertGetterCalls.push("condition");
      return condition;
    },
    getMessage: () => {
      assertGetterCalls.push("message");
      return message;
    },
  } as unknown as AssertStatement);
  assert.equal(state(visitor), "10,12,1");
  assert.equal(visitor.isSingleLineStatement(), false);
  assert.deepEqual(assertGetterCalls, ["condition", "message", "condition"]);

  const thenStatement = new CountingExpressionStatement(expressionWithLine(50));
  const elseStatement = new CountingExpressionStatement(expressionWithLine(10));
  visitor.init();
  visitor.visitIfElseStatement({
    getCondition: () => condition,
    getStatements: () => thenStatement,
    getElseStatements: () => elseStatement,
  } as unknown as IfElseStatement);
  assert.equal(state(visitor), "10,10,2");
  assert.deepEqual([thenStatement.visits, elseStatement.visits], [0, 1]);

  const init = expressionWithLine(3);
  const update = expressionWithLine(8);
  const forGetterCalls: string[] = [];
  visitor.init();
  visitor.visitForStatement({
    getStatements: () => {
      forGetterCalls.push("statements");
      return null;
    },
    getUpdate: () => {
      forGetterCalls.push("update");
      return update;
    },
    getCondition: () => {
      forGetterCalls.push("condition");
      return null;
    },
    getInit: () => {
      forGetterCalls.push("init");
      return init;
    },
  } as unknown as ForStatement);
  assert.equal(state(visitor), "8,8,2");
  assert.deepEqual([init.visits, update.visits], [0, 1]);
  assert.deepEqual(forGetterCalls, [
    "statements",
    "update",
    "update",
    "condition",
    "condition",
  ]);

  const tryBody = new ExpressionStatement(expressionWithLine(4));
  const catchBody = new ExpressionStatement(expressionWithLine(30));
  const finallyBody = new ExpressionStatement(expressionWithLine(40));
  visitor.init();
  visitor.visitTryStatement({
    getTryStatements: () => tryBody,
    getCatchClauses: () => new DefaultList([
      {
        accept(target: SingleLineStatementVisitor) {
          target.visitTryStatementCatchClause({
            getStatements: () => catchBody,
          } as unknown as TryStatementCatchClause);
        },
      } as unknown as Statement,
    ]),
    getFinallyStatements: () => finallyBody,
  } as unknown as TryStatement);
  assert.equal(state(visitor), "4,40,2");
});

test("expression visitors use the last relevant child, null fallback, and anonymous-body adjustment", () => {
  const visitor = new ExposedSingleLineStatementVisitor();
  const first = expressionWithLine(2);
  const last = expressionWithLine(9);

  visitor.init();
  visitor.acceptListExpression(new DefaultList<Expression>([first, last]));
  assert.equal(state(visitor), "-2,9,0");
  assert.deepEqual([first.visits, last.visits], [0, 1]);

  visitor.init();
  visitor.acceptListExpression(new DefaultList<Expression>());
  assert.equal(state(visitor), "-2,0,0");

  visitor.init();
  visitor.visitConstructorInvocationExpression({
    getParameters: () => null,
    getLineNumber: () => 15,
  } as unknown as ConstructorInvocationExpression);
  assert.equal(state(visitor), "-2,15,0");

  const parameterGetterCalls: string[] = [];
  visitor.init();
  visitor.visitConstructorInvocationExpression({
    getParameters: () => {
      parameterGetterCalls.push("parameters");
      return last as BaseExpression;
    },
    getLineNumber: () => {
      parameterGetterCalls.push("line");
      return 16;
    },
  } as unknown as ConstructorInvocationExpression);
  assert.equal(state(visitor), "-2,9,0");
  assert.deepEqual(parameterGetterCalls, ["parameters"]);

  visitor.init();
  visitor.visitNewArray({
    getDimensionExpressionList: () => last as BaseExpression,
    getLineNumber: () => 1,
  } as unknown as NewArray);
  assert.equal(state(visitor), "-2,9,0");

  visitor.init();
  visitor.visitNewExpression({
    getBodyDeclaration: () => ({}) as BodyDeclaration,
    getParameters: () => first as BaseExpression,
    getLineNumber: () => 20,
  } as unknown as NewExpression);
  assert.equal(state(visitor), "-2,21,0");
  assert.equal(first.visits, 0);
});

test("real statement dispatch reaches the specialized visitor", () => {
  const visitor = new ExposedSingleLineStatementVisitor();
  const statement: BaseStatement = new ExpressionStatement(expressionWithLine(27));

  visitor.init();
  statement.accept(visitor);

  assert.equal(state(visitor), "27,27,1");
  assert.equal(visitor.isSingleLineStatement(), true);
});
