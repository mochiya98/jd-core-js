import assert from "node:assert/strict";
import test from "node:test";

import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { TernaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TernaryOperatorExpression.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import type { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ClassFileBreakContinueStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileBreakContinueStatement.ts";
import type { ByteCodeParser } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeParser.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { StatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/StatementMaker.ts";
import type { WatchDog } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/WatchDog.ts";

interface DispatchMethods {
  makeStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void;
  updateJumpStatements(jumps: Statements): void;
}

class InspectableStatementMaker extends StatementMaker {
  public readonly events: string[] = [];
  private readonly expressions = new Map<BasicBlock, Expression>();
  private readonly expressionEffects = new Map<BasicBlock, () => void>();
  private readonly byteCodeExpressions = new Map<BasicBlock, Expression>();
  private expectedStatements: Statements | null = null;
  private stackIdentityValue: DefaultStack<Expression>;

  private constructor() {
    super(null as never, null as never, null as never);
    this.stackIdentityValue = this.stack;
  }

  public static create(): InspectableStatementMaker {
    const maker = Object.create(
      InspectableStatementMaker.prototype,
    ) as InspectableStatementMaker;
    Object.defineProperty(maker, "events", { value: [], writable: false });
    Object.defineProperty(maker, "expressions", { value: new Map() });
    Object.defineProperty(maker, "expressionEffects", { value: new Map() });
    Object.defineProperty(maker, "byteCodeExpressions", { value: new Map() });
    maker.stack = new DefaultStack<Expression>();
    maker.stackIdentityValue = maker.stack;
    maker.localVariableMaker = {} as LocalVariableMaker;
    maker.byteCodeParser = {} as ByteCodeParser;
    maker.typeBounds = new Map();
    maker.typeMaker = {
      isAssignable(): boolean {
        return false;
      },
    } as never;
    maker.expectedStatements = null;
    return maker;
  }

  public expectStatements(statements: Statements): void {
    this.expectedStatements = statements;
  }

  public setExpression(
    block: BasicBlock,
    expression: Expression,
    effect?: () => void,
  ): void {
    this.expressions.set(block, expression);
    if (effect !== undefined) {
      this.expressionEffects.set(block, effect);
    }
  }

  public setByteCodeExpression(
    block: BasicBlock,
    expression: Expression,
  ): void {
    this.byteCodeExpressions.set(block, expression);
  }

  public push(expression: Expression): void {
    this.stack.push(expression);
  }

  public pop(): Expression {
    return this.stack.pop();
  }

  public stackSize(): number {
    return this.stack.size();
  }

  public run(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    const method = (StatementMaker.prototype as unknown as DispatchMethods)
      .makeStatements;
    method.call(this, watchdog, basicBlock, statements, jumps);
  }

  public update(jumps: Statements): void {
    const method = (StatementMaker.prototype as unknown as DispatchMethods)
      .updateJumpStatements;
    method.call(this, jumps);
  }

  protected override makeExpression(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    _statements: Statements,
    _jumps: Statements,
  ): Expression {
    this.events.push(`expression:${basicBlock.getIndex()}:stack=${this.stack.size()}`);
    this.expressionEffects.get(basicBlock)?.();
    const expression = this.expressions.get(basicBlock);
    assert.ok(expression !== undefined);
    return expression;
  }

  protected override parseSwitch(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    _statements: Statements,
    _jumps: Statements,
  ): void {
    this.events.push(`switch:${basicBlock.getIndex()}`);
  }

  protected override parseTry(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    _statements: Statements,
    _jumps: Statements,
    jsr: boolean,
    eclipse: boolean,
  ): void {
    this.events.push(
      `try:${basicBlock.getIndex()}:jsr=${String(jsr)}:eclipse=${String(eclipse)}`,
    );
  }

  protected override parseJSR(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    _statements: Statements,
    _jumps: Statements,
  ): void {
    this.events.push(`jsr:${basicBlock.getIndex()}`);
  }

  protected override parseByteCode(
    basicBlock: BasicBlock,
    statements: Statements,
  ): void {
    this.events.push(
      `bytecode:${basicBlock.getIndex()}:statements=${String(statements === this.expectedStatements)}:stack=${String(this.stack === this.stackIdentityValue)}`,
    );
    const expression = this.byteCodeExpressions.get(basicBlock);
    if (expression !== undefined) {
      this.stack.push(expression);
    }
  }
}

function block(
  index: number,
  type: number,
  fromOffset = index,
  toOffset = index + 1,
  graph: ControlFlowGraph | null = null,
): BasicBlock {
  return new BasicBlock(
    graph,
    index,
    type,
    fromOffset,
    toOffset,
    false,
  );
}

function lineGraph(): ControlFlowGraph {
  return {
    getLineNumber(offset: number): number {
      return 100 + offset;
    },
  } as ControlFlowGraph;
}

function integer(value: number): IntegerConstantExpression {
  return new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, value);
}

function recordingWatchDog(events: string[]): WatchDog {
  return {
    check(parent: BasicBlock, child: BasicBlock): void {
      events.push(`check:${parent.getIndex()}->${child.getIndex()}`);
    },
  } as WatchDog;
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("StatementMaker dispatches START and linear byte-code blocks in source order", () => {
  const maker = InspectableStatementMaker.create();
  const start = block(1, BasicBlock.TYPE_START);
  const statementsBlock = block(2, BasicBlock.TYPE_STATEMENTS);
  const throwBlock = block(3, BasicBlock.TYPE_THROW);
  start.setNext(statementsBlock);
  statementsBlock.setNext(throwBlock);
  throwBlock.setNext(BasicBlock.END);
  const statements = new Statements();
  const jumps = new Statements();
  maker.expectStatements(statements);

  maker.run(recordingWatchDog(maker.events), start, statements, jumps);

  assert.deepEqual(maker.events, [
    "check:1->2",
    "check:2->3",
    "bytecode:2:statements=true:stack=true",
    "bytecode:3:statements=true:stack=true",
  ]);
  assert.equal(statements.size(), 0);
  assert.equal(jumps.size(), 0);
});

test("StatementMaker preserves terminal singleton and byte-code dispatch semantics", () => {
  const maker = InspectableStatementMaker.create();
  const watchdog = recordingWatchDog(maker.events);

  const terminalCases: ReadonlyArray<[number, Statement]> = [
    [BasicBlock.TYPE_RETURN, ReturnStatement.RETURN],
    [BasicBlock.TYPE_LOOP_START, ContinueStatement.CONTINUE],
    [BasicBlock.TYPE_LOOP_CONTINUE, ContinueStatement.CONTINUE],
    [BasicBlock.TYPE_LOOP_END, BreakStatement.BREAK],
  ];

  for (const [type, expected] of terminalCases) {
    const statements = new Statements();
    maker.run(watchdog, block(type, type), statements, new Statements());
    assert.equal(statements.size(), 1);
    assert.equal(statements.getFirst(), expected);
  }

  const returnValue = block(20, BasicBlock.TYPE_RETURN_VALUE);
  returnValue.setNext(block(21, BasicBlock.TYPE_RETURN));
  const gotoTernary = block(22, BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR);
  gotoTernary.setNext(block(23, BasicBlock.TYPE_RETURN));
  const statements = new Statements();
  maker.expectStatements(statements);
  maker.run(watchdog, returnValue, statements, new Statements());
  maker.run(watchdog, gotoTernary, statements, new Statements());

  assert.deepEqual(maker.events.slice(-2), [
    "bytecode:20:statements=true:stack=true",
    "bytecode:22:statements=true:stack=true",
  ]);
  assert.equal(statements.size(), 0);
});

test("StatementMaker reconstructs condition and ordinary ternary blocks with stack restoration", () => {
  const graph = lineGraph();
  const maker = InspectableStatementMaker.create();
  const condition = block(30, BasicBlock.TYPE_RETURN_VALUE, 30, 31, graph);
  const expressionTrueBlock = block(31, BasicBlock.TYPE_END, 31, 32, graph);
  const expressionFalseBlock = block(32, BasicBlock.TYPE_END, 32, 33, graph);
  const conditionTernary = block(
    33,
    BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR,
    33,
    34,
    graph,
  );
  conditionTernary.setCondition(condition);
  conditionTernary.setSub1(expressionTrueBlock);
  conditionTernary.setSub2(expressionFalseBlock);

  const conditionExpression = new BooleanExpression(130, true);
  const expressionTrue = integer(1);
  const expressionFalse = integer(2);
  const sentinel = integer(99);
  const drift = integer(77);
  maker.setByteCodeExpression(condition, conditionExpression);
  maker.setExpression(expressionTrueBlock, expressionTrue, () => maker.push(drift));
  maker.setExpression(expressionFalseBlock, expressionFalse);
  maker.push(sentinel);
  const statements = new Statements();
  maker.expectStatements(statements);

  maker.run(
    recordingWatchDog(maker.events),
    conditionTernary,
    statements,
    new Statements(),
  );

  assert.deepEqual(maker.events, [
    "check:33->30",
    "bytecode:30:statements=true:stack=true",
    "check:33->31",
    "expression:31:stack=1",
    "check:33->32",
    "expression:32:stack=1",
    "bytecode:33:statements=true:stack=true",
  ]);
  assert.equal(maker.stackSize(), 2);
  const ternary = maker.pop();
  assert.ok(ternary instanceof TernaryOperatorExpression);
  assert.equal(ternary.getLineNumber(), 133);
  assert.equal(ternary.getCondition(), conditionExpression);
  assert.equal(ternary.getTrueExpression(), expressionTrue);
  assert.equal(ternary.getFalseExpression(), expressionFalse);
  assert.equal(maker.pop(), sentinel);

  const ordinary = block(
    34,
    BasicBlock.TYPE_TERNARY_OPERATOR,
    34,
    35,
    graph,
  );
  ordinary.setCondition(condition);
  ordinary.setSub1(expressionTrueBlock);
  ordinary.setSub2(expressionFalseBlock);
  ordinary.setNext(BasicBlock.RETURN);
  maker.events.length = 0;
  maker.push(sentinel);
  maker.run(recordingWatchDog(maker.events), ordinary, statements, new Statements());

  assert.deepEqual(maker.events, [
    "check:34->30",
    "bytecode:30:statements=true:stack=true",
    "check:34->31",
    "expression:31:stack=1",
    "check:34->32",
    "expression:32:stack=1",
    "check:34->-1",
  ]);
  assert.equal(statements.getLast(), ReturnStatement.RETURN);
  assert.ok(maker.pop() instanceof TernaryOperatorExpression);
  assert.equal(maker.pop(), sentinel);
});

test("StatementMaker creates shared jump placeholders and replaces unresolved jumps in order", () => {
  const maker = InspectableStatementMaker.create();
  const statements = new Statements();
  const jumps = new Statements();
  const jumpBlock = block(40, BasicBlock.TYPE_JUMP, 7, 19);

  maker.run(recordingWatchDog(maker.events), jumpBlock, statements, jumps);

  assert.equal(statements.size(), 1);
  assert.equal(jumps.size(), 1);
  assert.equal(statements.getFirst(), jumps.getFirst());
  const jump = statements.getFirst();
  assert.ok(jump instanceof ClassFileBreakContinueStatement);
  assert.equal(jump.getOffset(), 7);
  assert.equal(jump.getTargetOffset(), 19);
  assert.equal(jump.getStatement(), null);

  maker.update(jumps);
  const comment = jump.getStatement();
  assert.ok(comment instanceof CommentStatement);
  assert.equal(comment.getText(), "// Byte code: goto -> 19");

  const first = new ClassFileBreakContinueStatement(1, 2);
  const malformed = new Statements(first, ReturnStatement.RETURN);
  assert.equal(errorName(() => maker.update(malformed)), "ClassCastException");
  const firstComment = first.getStatement();
  assert.ok(firstComment instanceof CommentStatement);
  assert.equal(firstComment.getText(), "// Byte code: goto -> 2");

  const nullEntry = new Statements();
  nullEntry.add(null as never);
  assert.equal(errorName(() => maker.update(nullEntry)), "NullPointerException");
});

test("StatementMaker dispatches switch, try variants, JSR, RET, and switch break", () => {
  const maker = InspectableStatementMaker.create();
  const statements = new Statements();
  const watchdog = recordingWatchDog(maker.events);

  for (const [index, type] of [
    [60, BasicBlock.TYPE_SWITCH],
    [61, BasicBlock.TYPE_TRY],
    [62, BasicBlock.TYPE_TRY_JSR],
    [63, BasicBlock.TYPE_TRY_ECLIPSE],
    [64, BasicBlock.TYPE_JSR],
  ] as const) {
    maker.run(watchdog, block(index, type), statements, new Statements());
  }

  const ret = block(65, BasicBlock.TYPE_RET);
  maker.expectStatements(statements);
  maker.run(watchdog, ret, statements, new Statements());
  maker.run(
    watchdog,
    block(66, BasicBlock.TYPE_SWITCH_BREAK),
    statements,
    new Statements(),
  );

  assert.deepEqual(maker.events, [
    "switch:60",
    "try:61:jsr=false:eclipse=false",
    "try:62:jsr=true:eclipse=false",
    "try:63:jsr=false:eclipse=true",
    "jsr:64",
    "bytecode:65:statements=true:stack=true",
  ]);
  assert.equal(statements.getLast(), BreakStatement.BREAK);
});

test("StatementMaker creates infinite goto loops and leaves unexpected blocks inert", () => {
  const maker = InspectableStatementMaker.create();
  const statements = new Statements();

  maker.run(
    recordingWatchDog(maker.events),
    block(50, BasicBlock.TYPE_INFINITE_GOTO),
    statements,
    new Statements(),
  );

  const loop = statements.getFirst();
  assert.ok(loop instanceof WhileStatement);
  assert.equal(loop.getCondition(), BooleanExpression.TRUE);
  assert.equal(loop.getStatements(), null);

  for (const type of [BasicBlock.TYPE_DELETED]) {
    const untouchedStatements = new Statements();
    const untouchedJumps = new Statements();
    maker.run(
      recordingWatchDog(maker.events),
      block(60 + type, type),
      untouchedStatements,
      untouchedJumps,
    );
    assert.equal(untouchedStatements.size(), 0);
    assert.equal(untouchedJumps.size(), 0);
  }

  assert.doesNotThrow(() =>
    maker.run(
      recordingWatchDog(maker.events),
      block(70, BasicBlock.TYPE_END),
      null as never,
      null as never,
    ),
  );
  assert.doesNotThrow(() =>
    maker.run(
      recordingWatchDog(maker.events),
      block(71, BasicBlock.TYPE_DELETED),
      null as never,
      null as never,
    ),
  );
});
