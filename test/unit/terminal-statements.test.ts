import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { ByteCodeStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ByteCodeStatement.ts";
import { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";

if (false) {
  // @ts-expect-error Java exposes the no-argument BreakStatement constructor only to subclasses and the singleton.
  new BreakStatement();
  // @ts-expect-error Java exposes the no-argument ContinueStatement constructor only to subclasses and the singleton.
  new ContinueStatement();
  // @ts-expect-error Java exposes ReturnStatement construction only to subclasses and the RETURN singleton.
  new ReturnStatement();
  // @ts-expect-error Java singleton fields are immutable to typed consumers.
  BreakStatement.BREAK = BreakStatement.BREAK;
  // @ts-expect-error Java singleton fields are immutable to typed consumers.
  ContinueStatement.CONTINUE = ContinueStatement.CONTINUE;
  // @ts-expect-error Java singleton fields are immutable to typed consumers.
  ReturnStatement.RETURN = ReturnStatement.RETURN;
}

class RecordingVisitor extends AbstractNopStatementVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitBreakStatement(statement: BreakStatement): void {
    this.calls.push(["break", statement]);
  }

  public override visitByteCodeStatement(statement: ByteCodeStatement): void {
    this.calls.push(["byteCode", statement]);
  }

  public override visitCommentStatement(statement: CommentStatement): void {
    this.calls.push(["comment", statement]);
  }

  public override visitContinueStatement(statement: ContinueStatement): void {
    this.calls.push(["continue", statement]);
  }

  public override visitReturnStatement(statement: ReturnStatement): void {
    this.calls.push(["return", statement]);
  }
}

test("terminal statements preserve singleton, payload, predicate, and inherited single-node behavior", () => {
  const breakSingleton = BreakStatement.BREAK;
  const continueSingleton = ContinueStatement.CONTINUE;
  const returnSingleton = ReturnStatement.RETURN;
  const labeledBreak = new BreakStatement("outer");
  const labeledContinue = new ContinueStatement("inner");
  const nullBreak = new BreakStatement(null);
  const nullContinue = new ContinueStatement(null);
  const byteCode = new ByteCodeStatement("aload_0\nreturn");
  const comment = new CommentStatement("/* marker */");
  const nullByteCode = new ByteCodeStatement(null);
  const nullComment = new CommentStatement(null);

  assert.equal(breakSingleton.constructor, BreakStatement);
  assert.equal(continueSingleton.constructor, ContinueStatement);
  assert.equal(returnSingleton.constructor, ReturnStatement);
  assert.equal(BreakStatement.BREAK, breakSingleton);
  assert.equal(ContinueStatement.CONTINUE, continueSingleton);
  assert.equal(ReturnStatement.RETURN, returnSingleton);
  assert.equal(breakSingleton.getLabel(), null);
  assert.equal(continueSingleton.getLabel(), null);
  assert.equal(labeledBreak.getLabel(), "outer");
  assert.equal(labeledContinue.getLabel(), "inner");
  assert.equal(nullBreak.getLabel(), null);
  assert.equal(nullContinue.getLabel(), null);
  assert.equal(byteCode.getText(), "aload_0\nreturn");
  assert.equal(comment.getText(), "/* marker */");
  assert.equal(nullByteCode.getText(), null);
  assert.equal(nullComment.getText(), null);

  assert.equal(breakSingleton.isBreakStatement(), true);
  assert.equal(continueSingleton.isContinueStatement(), true);
  assert.equal(returnSingleton.isReturnStatement(), true);
  assert.equal(byteCode.isBreakStatement(), false);
  assert.equal(comment.isContinueStatement(), false);
  assert.equal(returnSingleton.toString(), "ReturnStatement{}");

  for (const statement of [
    breakSingleton,
    labeledBreak,
    continueSingleton,
    labeledContinue,
    returnSingleton,
    byteCode,
    comment,
  ]) {
    assert.equal(statement.size(), 1);
    assert.equal(statement.getFirst(), statement);
    assert.equal(statement.getLast(), statement);
    assert.equal([...statement][0], statement);
  }
});

test("terminal statements use distinct named visitor dispatch", () => {
  const statements = [
    BreakStatement.BREAK,
    new ByteCodeStatement("byte code"),
    new CommentStatement("comment"),
    ContinueStatement.CONTINUE,
    ReturnStatement.RETURN,
  ] as const;
  const visitor = new RecordingVisitor();

  for (const statement of statements) {
    statement.accept(visitor);
  }

  assert.deepEqual(visitor.calls, [
    ["break", statements[0]],
    ["byteCode", statements[1]],
    ["comment", statements[2]],
    ["continue", statements[3]],
    ["return", statements[4]],
  ]);
});
