import assert from "node:assert/strict";
import test from "node:test";

import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { DoWhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/DoWhileStatement.ts";
import { LabelStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LabelStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ClassFileBreakContinueStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileBreakContinueStatement.ts";
import { LoopStatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LoopStatementMaker.ts";

function basicBlock(index: number, fromOffset: number, toOffset: number): BasicBlock {
  return new BasicBlock(
    null,
    index,
    BasicBlock.TYPE_STATEMENTS,
    fromOffset,
    toOffset,
    false,
  );
}

function loopBlock(
  index: number,
  toOffset: number,
  continueOffset: number,
  breakOffset: number,
): BasicBlock {
  const loop = new BasicBlock(
    null,
    index,
    BasicBlock.TYPE_LOOP,
    5,
    toOffset,
    false,
  );
  loop.setSub1(basicBlock(index + 100, continueOffset, continueOffset + 1));
  loop.setNext(basicBlock(index + 200, breakOffset, breakOffset + 1));
  return loop;
}

test("makeDoWhileLoop removes trailing continues before preserving the body and condition identities", () => {
  const condition = new BooleanExpression(11, true);
  const body = new Statements(
    ReturnStatement.RETURN,
    ContinueStatement.CONTINUE,
    ContinueStatement.CONTINUE,
  );

  const result = LoopStatementMaker.makeDoWhileLoop(
    loopBlock(7, 90, 20, 80),
    condition,
    body,
    new Statements(),
  );

  assert.ok(result instanceof DoWhileStatement);
  assert.equal(result.getCondition(), condition);
  assert.equal(result.getStatements(), body);
  assert.equal(body.size(), 1);
  assert.equal(body.getFirst(), ReturnStatement.RETURN);
});

test("makeDoWhileLoop rewrites direct continue and break targets in iterator order and wraps the loop once", () => {
  const directContinue = new ClassFileBreakContinueStatement(30, 20);
  const directBreak = new ClassFileBreakContinueStatement(40, 90);
  const internalContinue = new ClassFileBreakContinueStatement(50, 60);
  const untouched = new ClassFileBreakContinueStatement(100, 110);
  const jumps = new Statements(
    directContinue,
    directBreak,
    internalContinue,
    untouched,
  );

  const result = LoopStatementMaker.makeDoWhileLoop(
    loopBlock(7, 90, 20, 0),
    BooleanExpression.TRUE,
    new Statements(),
    jumps,
  );

  assert.ok(result instanceof LabelStatement);
  assert.equal(result.getLabel(), "label7");
  assert.ok(result.getStatement() instanceof DoWhileStatement);

  assert.ok(directContinue.getStatement() instanceof ContinueStatement);
  assert.equal(
    (directContinue.getStatement() as ContinueStatement).getLabel(),
    "label7",
  );
  assert.ok(directBreak.getStatement() instanceof BreakStatement);
  assert.equal((directBreak.getStatement() as BreakStatement).getLabel(), "label7");
  assert.equal(internalContinue.getStatement(), ContinueStatement.CONTINUE);

  assert.equal(jumps.size(), 1);
  assert.equal(jumps.getFirst(), untouched);
  assert.equal(untouched.getStatement(), null);
  assert.equal(untouched.isContinueLabel(), false);
});

test("makeDoWhileLoop propagates an exiting inner jump and labels it only when an enclosing loop contains its target", () => {
  const jump = new ClassFileBreakContinueStatement(30, 100);
  const jumps = new Statements(jump);

  const inner = LoopStatementMaker.makeDoWhileLoop(
    loopBlock(3, 80, 20, 80),
    BooleanExpression.TRUE,
    new Statements(),
    jumps,
  );

  assert.ok(inner instanceof DoWhileStatement);
  assert.equal(jump.isContinueLabel(), true);
  assert.equal(jump.getStatement(), null);
  assert.equal(jumps.size(), 1);

  const outer = LoopStatementMaker.makeDoWhileLoop(
    loopBlock(4, 120, 10, 120),
    BooleanExpression.TRUE,
    new Statements(),
    jumps,
  );

  assert.ok(outer instanceof LabelStatement);
  assert.equal(outer.getLabel(), "label4");
  assert.ok(jump.getStatement() instanceof ContinueStatement);
  assert.equal((jump.getStatement() as ContinueStatement).getLabel(), "label4");
  assert.equal(jumps.isEmpty(), true);
});
