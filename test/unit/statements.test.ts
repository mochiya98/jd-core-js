import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import type { StatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/StatementVisitor.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class ProbeStatement extends BaseStatement {
  public readonly label: string;

  public constructor(label: string) {
    super();
    this.label = label;
  }

  public accept(_visitor: StatementVisitor): void {}

  public override toString(): string {
    return this.label;
  }
}

class RecordingVisitor extends AbstractNopStatementVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitStatements(statement: unknown): void {
    this.calls.push(["statements", statement]);
  }
}

const falsePredicateNames = [
  "isBreakStatement",
  "isContinueStatement",
  "isExpressionStatement",
  "isForStatement",
  "isIfStatement",
  "isIfElseStatement",
  "isLabelStatement",
  "isLambdaExpressionStatement",
  "isLocalVariableDeclarationStatement",
  "isMonitorEnterStatement",
  "isMonitorExitStatement",
  "isReturnStatement",
  "isReturnExpressionStatement",
  "isSwitchStatement",
  "isSwitchStatementLabelBlock",
  "isSwitchStatementMultiLabelsBlock",
  "isThrowStatement",
  "isTryStatement",
  "isWhileStatement",
] as const;

test("Statements preserves constructors and inherited DefaultList behavior", () => {
  const first = new ProbeStatement("first");
  const second = new ProbeStatement("second");
  const third = new ProbeStatement("third");
  const source = [first, second];

  const empty = new Statements();
  const withCapacity = new Statements(4);
  const fromCollection = new Statements(source);
  const emptyCollection = new Statements([]);
  const oneFromCollection = new Statements([first]);
  const oneFromVarargs = new Statements(first);
  const fromVarargs = new Statements(first, second, third);
  const copiedStatements = new Statements(fromVarargs);
  source[0] = third;

  assert.equal(empty.size(), 0);
  assert.equal(withCapacity.size(), 0);
  assert.equal(fromCollection.get(0), first);
  assert.equal(emptyCollection.size(), 0);
  assert.equal(oneFromCollection.getFirst(), first);
  assert.equal(oneFromVarargs.getFirst(), first);
  assert.deepEqual(fromVarargs.toArray(), [first, second, third]);
  assert.notEqual(copiedStatements, fromVarargs);
  assert.deepEqual(copiedStatements.toArray(), [first, second, third]);
  assertJavaError(
    () => new Statements(null as unknown as Iterable<ProbeStatement>),
    "NullPointerException",
  );

  assert.equal(fromVarargs.isList(), true);
  assert.equal(fromVarargs.getList(), fromVarargs);
  assert.equal(fromVarargs.getFirst(), first);
  assert.equal(fromVarargs.getLast(), third);
  assert.equal(fromVarargs.set(1, third), second);
  fromVarargs.add(1, second);
  assert.equal(fromVarargs.removeFirst(), first);
  assert.equal(fromVarargs.removeLast(), third);
  assert.deepEqual(fromVarargs.toArray(), [second, third]);
  assert.equal(fromVarargs.toString(), "[second, third]");

  const iterator = fromCollection.iterator();
  assert.equal(iterator.next(), first);
  fromCollection.add(third);
  assertJavaError(() => iterator.next(), "ConcurrentModificationException");
});

test("Statements preserves BaseStatement defaults and named visitor dispatch", () => {
  const statements = new Statements();

  for (const predicateName of falsePredicateNames) {
    assert.equal(statements[predicateName](), false, predicateName);
  }
  assert.equal(statements.isStatements(), true);
  assert.equal(statements.getCondition(), NoStatement.NO_STATEMENT.getCondition());
  assert.equal(statements.getExpression(), NoStatement.NO_STATEMENT.getExpression());
  assert.equal(statements.getMonitor(), NoStatement.NO_STATEMENT.getMonitor());
  assert.equal(statements.getElseStatements(), NoStatement.NO_STATEMENT);
  assert.equal(statements.getFinallyStatements(), NoStatement.NO_STATEMENT);
  assert.equal(statements.getStatements(), NoStatement.NO_STATEMENT);
  assert.equal(statements.getTryStatements(), NoStatement.NO_STATEMENT);
  assert.equal(statements.getInit(), NoStatement.NO_STATEMENT.getInit());
  assert.equal(statements.getUpdate(), NoStatement.NO_STATEMENT.getUpdate());
  assert.equal(statements.getCatchClauses(), DefaultList.emptyList());
  assert.equal(statements.getLineNumber(), UNKNOWN_LINE_NUMBER);

  const visitor = new RecordingVisitor();
  statements.accept(visitor);
  assert.deepEqual(visitor.calls, [["statements", statements]]);
});
