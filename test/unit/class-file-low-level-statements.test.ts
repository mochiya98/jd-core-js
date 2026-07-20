import assert from "node:assert/strict";
import test from "node:test";

import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import type { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import type { StatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/StatementVisitor.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ClassFileBreakContinueStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileBreakContinueStatement.ts";
import { ClassFileMonitorEnterStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileMonitorEnterStatement.ts";
import { ClassFileMonitorExitStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileMonitorExitStatement.ts";

class WrappedStatement extends BaseStatement implements Statement {
  public override accept(visitor: StatementVisitor): void {
    visitor.visitBreakStatement(BreakStatement.BREAK);
  }

  public override toString(): string {
    return "WrappedStatement";
  }
}

class TrackingVisitor extends AbstractNopStatementVisitor {
  public breakCalls = 0;
  public comments: CommentStatement[] = [];

  public override visitBreakStatement(_statement: BreakStatement): void {
    this.breakCalls += 1;
  }

  public override visitCommentStatement(statement: CommentStatement): void {
    this.comments.push(statement);
  }
}

test("ClassFileBreakContinueStatement preserves Java state, delegation, and text", () => {
  const statement = new ClassFileBreakContinueStatement(
    0x1_0000_0001,
    0xffff_ffff,
  );
  const visitor = new TrackingVisitor();

  assert.equal(statement.getOffset(), 1);
  assert.equal(statement.getTargetOffset(), -1);
  assert.equal(statement.getStatement(), null);
  assert.equal(statement.isContinueLabel(), false);
  assert.equal(statement.isBreakStatement(), false);
  assert.equal(statement.isContinueStatement(), false);
  assert.equal(statement.isMonitorEnterStatement(), false);
  assert.equal(statement.isMonitorExitStatement(), false);
  assert.equal(statement.getExpression(), NoExpression.NO_EXPRESSION);
  assert.equal(statement.size(), 1);
  assert.equal(statement.getFirst(), statement);
  assert.equal(statement.getLast(), statement);
  assert.equal(statement.toString(), "ClassFileBreakContinueStatement{}");
  statement.accept(visitor);
  assert.equal(visitor.breakCalls, 0);

  const wrapped = new WrappedStatement();
  statement.setStatement(wrapped);
  statement.setContinueLabel(true);

  assert.equal(statement.getStatement(), wrapped);
  assert.equal(statement.isContinueLabel(), true);
  assert.equal(
    statement.toString(),
    "ClassFileBreakContinueStatement{WrappedStatement}",
  );
  statement.accept(visitor);
  assert.equal(visitor.breakCalls, 1);

  statement.setStatement(null);
  statement.setContinueLabel(false);
  statement.accept(visitor);
  assert.equal(visitor.breakCalls, 1);
  assert.equal(statement.toString(), "ClassFileBreakContinueStatement{}");
});

test("monitor wrappers retain monitor identity, capture comment text, and dispatch as comments", () => {
  const monitor = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 7);
  const enter = new ClassFileMonitorEnterStatement(monitor);
  const exit = new ClassFileMonitorExitStatement(monitor);
  const visitor = new TrackingVisitor();

  assert.equal(enter.getMonitor(), monitor);
  assert.equal(exit.getMonitor(), monitor);
  assert.equal(enter.isMonitorEnterStatement(), true);
  assert.equal(enter.isMonitorExitStatement(), false);
  assert.equal(exit.isMonitorEnterStatement(), false);
  assert.equal(exit.isMonitorExitStatement(), true);
  assert.equal(
    enter.getText(),
    "/* monitor enter IntegerConstantExpression{type=PrimitiveType{primitive=int}, value=7} */",
  );
  assert.equal(
    exit.getText(),
    "/* monitor exit IntegerConstantExpression{type=PrimitiveType{primitive=int}, value=7} */",
  );

  monitor.setType(PrimitiveType.TYPE_LONG);

  assert.equal(
    enter.getText(),
    "/* monitor enter IntegerConstantExpression{type=PrimitiveType{primitive=int}, value=7} */",
  );
  assert.equal(
    enter.toString(),
    "ClassFileMonitorEnterStatement{IntegerConstantExpression{type=PrimitiveType{primitive=long}, value=7}}",
  );
  assert.equal(
    exit.toString(),
    "ClassFileMonitorExitStatement{IntegerConstantExpression{type=PrimitiveType{primitive=long}, value=7}}",
  );

  enter.accept(visitor);
  exit.accept(visitor);
  assert.deepEqual(visitor.comments, [enter, exit]);
});

test("monitor wrappers preserve Java null rendering", () => {
  const enter = new ClassFileMonitorEnterStatement(null);
  const exit = new ClassFileMonitorExitStatement(null);

  assert.equal(enter.getMonitor(), null);
  assert.equal(exit.getMonitor(), null);
  assert.equal(enter.getText(), "/* monitor enter null */");
  assert.equal(exit.getText(), "/* monitor exit null */");
  assert.equal(enter.toString(), "ClassFileMonitorEnterStatement{null}");
  assert.equal(exit.toString(), "ClassFileMonitorExitStatement{null}");
});
