import assert from "node:assert/strict";
import test from "node:test";

import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { DoWhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/DoWhileStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import type { StatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/StatementVisitor.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import {
  BasicBlock,
  BasicBlockSwitchCase,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import type { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ClassFileBreakContinueStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileBreakContinueStatement.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { StatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/StatementMaker.ts";
import type { WatchDog } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/WatchDog.ts";

interface StatementMakerMethods {
  makeStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void;
  parseLoop(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void;
  countStartLoop(basicBlock: BasicBlock): number;
  createDoWhileContinue(last: BasicBlock): void;
}

interface StatementMakerStaticMethods {
  changeEndLoopToStartLoop(
    visited: { get(index: number): boolean; set(index: number): void },
    basicBlock: BasicBlock,
  ): void;
}

class RecordingCommentStatement extends CommentStatement {
  private readonly events: string[];

  public constructor(text: string, events: string[]) {
    super(text);
    this.events = events;
  }

  public override accept(visitor: StatementVisitor): void {
    this.events.push(`statement:${visitor.constructor.name}`);
    super.accept(visitor);
  }
}

class FinalizationStatementMaker extends StatementMaker {
  public readonly events: string[] = [];

  private constructor() {
    super(null as never, null as never, null as never);
  }

  public static create(): FinalizationStatementMaker {
    const maker = Object.create(
      FinalizationStatementMaker.prototype,
    ) as FinalizationStatementMaker;
    Object.defineProperty(maker, "events", { value: [], writable: false });

    maker.stack = new DefaultStack<Expression>();
    maker.removeFinallyStatementsFlag = true;
    maker.mergeTryWithResourcesStatementFlag = true;
    maker.localVariableMaker = {
      pushFrame(statements: Statements): void {
        maker.events.push(`push:${statements.size()}`);
      },
      popFrame(): void {
        maker.events.push(`pop:${String(maker.resultStatements?.size())}`);
      },
    } as LocalVariableMaker;
    maker.removeFinallyStatementsVisitor = {
      init(): void {
        maker.events.push("finally:init");
      },
      visitStatements(statements: Statements): void {
        maker.events.push(`finally:visit:${statements.size()}`);
      },
    } as never;
    maker.removeBinaryOpReturnStatementsVisitor = {
      visitStatements(statements: Statements): void {
        maker.events.push(`binary:visit:${statements.size()}`);
      },
    } as never;
    maker.updateIntegerConstantTypeVisitor = {
      visitStatements(statements: Statements): void {
        maker.events.push(`integer:visit:${statements.size()}`);
      },
    } as never;
    return maker;
  }

  private resultStatements: Statements | null = null;

  protected override makeStatements(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    this.resultStatements = statements;
    this.events.push(`build:${basicBlock.getIndex()}`);
    statements.add(new RecordingCommentStatement("body", this.events));
    statements.add(ReturnStatement.RETURN);
    jumps.add(new ClassFileBreakContinueStatement(3, 9));
  }

  protected override replacePreOperatorWithPostOperator(
    statements: Statements,
  ): void {
    this.events.push(`replace:${statements.size()}`);
  }

  protected override updateJumpStatements(jumps: Statements): void {
    this.events.push(`jumps:${jumps.size()}`);
  }
}

class LoopStatementMakerHarness extends StatementMaker {
  public readonly events: string[] = [];
  public readonly subUpdates: Array<number | null> = [];
  private readonly builders = new Map<
    BasicBlock,
    (statements: Statements) => void
  >();
  private readonly subStatementMap = new Map<BasicBlock, Statements>();

  private constructor() {
    super(null as never, null as never, null as never);
  }

  public static create(): LoopStatementMakerHarness {
    const maker = Object.create(
      LoopStatementMakerHarness.prototype,
    ) as LoopStatementMakerHarness;
    Object.defineProperty(maker, "events", { value: [], writable: false });
    Object.defineProperty(maker, "subUpdates", {
      value: [],
      writable: false,
    });
    Object.defineProperty(maker, "builders", { value: new Map() });
    Object.defineProperty(maker, "subStatementMap", { value: new Map() });
    maker.stack = new DefaultStack<Expression>();
    maker.majorVersion = 48;
    maker.typeBounds = new Map();
    maker.localVariableMaker = {} as LocalVariableMaker;
    return maker;
  }

  public setBuilder(
    basicBlock: BasicBlock,
    builder: (statements: Statements) => void,
  ): void {
    this.builders.set(basicBlock, builder);
  }

  public setSubStatements(
    basicBlock: BasicBlock,
    statements: Statements,
  ): void {
    this.subStatementMap.set(basicBlock, statements);
  }

  public push(expression: Expression): void {
    this.stack.push(expression);
  }

  public runDispatch(basicBlock: BasicBlock): void {
    const method = (StatementMaker.prototype as unknown as StatementMakerMethods)
      .makeStatements;
    method.call(
      this,
      {} as WatchDog,
      basicBlock,
      new Statements(),
      new Statements(),
    );
  }

  public runParseLoop(
    basicBlock: BasicBlock,
    statements: Statements,
    jumps = new Statements(),
  ): void {
    const method = (StatementMaker.prototype as unknown as StatementMakerMethods)
      .parseLoop;
    method.call(this, {} as WatchDog, basicBlock, statements, jumps);
  }

  public count(basicBlock: BasicBlock): number {
    const method = (StatementMaker.prototype as unknown as StatementMakerMethods)
      .countStartLoop;
    return method.call(this, basicBlock);
  }

  public createContinue(last: BasicBlock): void {
    const method = (StatementMaker.prototype as unknown as StatementMakerMethods)
      .createDoWhileContinue;
    method.call(this, last);
  }

  public static rewrite(
    basicBlock: BasicBlock,
    visited = new TestBitSet(),
  ): void {
    const method = StatementMaker as unknown as StatementMakerStaticMethods;
    method.changeEndLoopToStartLoop(visited, basicBlock);
  }

  protected override makeStatements(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    _jumps: Statements,
  ): void {
    this.events.push(`build:${basicBlock.getIndex()}`);
    this.builders.get(basicBlock)?.(statements);
  }

  protected override makeSubStatements(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    _statements: Statements,
    _jumps: Statements,
    updateBasicBlock?: BasicBlock | null,
  ): Statements {
    this.events.push(`sub:${basicBlock.getIndex()}`);
    this.subUpdates.push(updateBasicBlock?.getIndex() ?? null);
    const value = this.subStatementMap.get(basicBlock);
    assert.ok(value !== undefined);
    return value;
  }

  protected override replacePreOperatorWithPostOperator(
    statements: Statements,
  ): void {
    this.events.push(`replace:${statements.size()}`);
    super.replacePreOperatorWithPostOperator(statements);
  }
}

class LoopDispatchStatementMaker extends StatementMaker {
  public readonly events: string[] = [];

  private constructor() {
    super(null as never, null as never, null as never);
  }

  public static create(): LoopDispatchStatementMaker {
    const maker = Object.create(
      LoopDispatchStatementMaker.prototype,
    ) as LoopDispatchStatementMaker;
    Object.defineProperty(maker, "events", { value: [], writable: false });
    maker.stack = new DefaultStack<Expression>();
    return maker;
  }

  public runDispatch(basicBlock: BasicBlock): void {
    const method = (StatementMaker.prototype as unknown as StatementMakerMethods)
      .makeStatements;
    method.call(
      this,
      {} as WatchDog,
      basicBlock,
      new Statements(),
      new Statements(),
    );
  }

  protected override parseLoop(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    _statements: Statements,
    _jumps: Statements,
  ): void {
    this.events.push(`loop:${basicBlock.getIndex()}`);
  }
}

class TestBitSet {
  private readonly values = new Set<number>();

  public get(index: number): boolean {
    return this.values.has(index);
  }

  public set(index: number): void {
    this.values.add(index);
  }
}

function graph(): ControlFlowGraph {
  return {
    getLineNumber(offset: number): number {
      return 100 + offset;
    },
  } as ControlFlowGraph;
}

function block(
  index: number,
  type: number,
  fromOffset = index,
  toOffset = index + 1,
): BasicBlock {
  return new BasicBlock(graph(), index, type, fromOffset, toOffset, false);
}

function integer(value: number): IntegerConstantExpression {
  return new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, value);
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("StatementMaker dispatches loop blocks to loop reconstruction", () => {
  const maker = LoopDispatchStatementMaker.create();
  const loop = block(7, BasicBlock.TYPE_LOOP, 10, 20);

  maker.runDispatch(loop);

  assert.deepEqual(maker.events, ["loop:7"]);
});

test("StatementMaker reconstructs while and direct do-while loop shapes", () => {
  const whileMaker = LoopStatementMakerHarness.create();
  const loop = block(1, BasicBlock.TYPE_LOOP, 0, 20);
  const ifBlock = block(2, BasicBlock.TYPE_IF, 1, 10);
  const conditionBlock = block(3, BasicBlock.TYPE_CONDITION);
  const bodyBlock = block(4, BasicBlock.TYPE_END);
  const nextBlock = block(5, BasicBlock.TYPE_END, 30, 31);
  const condition = new BooleanExpression(20, true);
  const bodyStatements = new Statements(new CommentStatement("while-body"));
  loop.setSub1(ifBlock);
  loop.setNext(nextBlock);
  ifBlock.setCondition(conditionBlock);
  ifBlock.setSub1(bodyBlock);
  ifBlock.setNext(BasicBlock.LOOP_END);
  whileMaker.setBuilder(conditionBlock, () => whileMaker.push(condition));
  whileMaker.setSubStatements(bodyBlock, bodyStatements);

  const statements = new Statements();
  whileMaker.runParseLoop(loop, statements);

  const whileStatement = statements.getFirst();
  assert.ok(whileStatement instanceof WhileStatement);
  assert.equal(whileStatement.getCondition(), condition);
  assert.equal(whileStatement.getStatements(), bodyStatements);
  assert.deepEqual(whileMaker.events, ["build:3", "sub:4", "build:5"]);

  const doMaker = LoopStatementMakerHarness.create();
  const doLoop = block(11, BasicBlock.TYPE_LOOP, 40, 60);
  const doIf = block(12, BasicBlock.TYPE_IF, 41, 50);
  const doConditionBlock = block(13, BasicBlock.TYPE_CONDITION);
  const doNext = block(14, BasicBlock.TYPE_END, 70, 71);
  const doCondition = new BooleanExpression(50, false);
  const operand = integer(1);
  doLoop.setSub1(doIf);
  doLoop.setNext(doNext);
  doIf.setCondition(doConditionBlock);
  doIf.setSub1(BasicBlock.LOOP_END);
  doIf.setNext(BasicBlock.LOOP_START);
  doMaker.setBuilder(doConditionBlock, (nestedStatements) => {
    nestedStatements.add(
      new ExpressionStatement(new PreOperatorExpression(50, "++", operand)),
    );
    doMaker.push(doCondition);
  });

  const doStatements = new Statements();
  doMaker.runParseLoop(doLoop, doStatements);

  const doWhileStatement = doStatements.getFirst();
  assert.ok(doWhileStatement instanceof DoWhileStatement);
  assert.equal(doWhileStatement.getCondition(), doCondition);
  const doBody = doWhileStatement.getStatements();
  assert.ok(doBody instanceof Statements);
  assert.equal(doBody.size(), 1);
  assert.equal(doBody.getFirst().getExpression().isPostOperatorExpression(), true);
  assert.equal(doConditionBlock.mustInverseCondition(), true);
  assert.deepEqual(doMaker.events, ["build:13", "replace:1", "build:14"]);
});

test("StatementMaker unwraps loop updates and reconstructs inverse while shapes", () => {
  const maker = LoopStatementMakerHarness.create();
  const loop = block(15, BasicBlock.TYPE_LOOP, 80, 120);
  const wrapper = block(16, BasicBlock.TYPE_IF, 81, 90);
  const ifBlock = block(17, BasicBlock.TYPE_IF, 91, 100);
  const conditionBlock = block(18, BasicBlock.TYPE_CONDITION);
  const bodyBlock = block(19, BasicBlock.TYPE_STATEMENTS);
  const updateBlock = block(20, BasicBlock.TYPE_STATEMENTS);
  const nextBlock = block(21, BasicBlock.TYPE_END, 130, 131);
  const condition = new BooleanExpression(100, false);
  const bodyStatements = new Statements(new CommentStatement("inverse-body"));
  loop.setSub1(wrapper);
  loop.setNext(nextBlock);
  wrapper.setCondition(BasicBlock.END);
  wrapper.setSub1(ifBlock);
  wrapper.setNext(updateBlock);
  ifBlock.setCondition(conditionBlock);
  ifBlock.setSub1(BasicBlock.LOOP_END);
  ifBlock.setNext(bodyBlock);
  maker.setBuilder(conditionBlock, () => maker.push(condition));
  maker.setSubStatements(bodyBlock, bodyStatements);

  const statements = new Statements();
  maker.runParseLoop(loop, statements);

  const whileStatement = statements.getFirst();
  assert.ok(whileStatement instanceof WhileStatement);
  assert.equal(whileStatement.getCondition(), condition);
  assert.equal(whileStatement.getStatements(), bodyStatements);
  assert.equal(conditionBlock.mustInverseCondition(), true);
  assert.deepEqual(maker.subUpdates, [updateBlock.getIndex()]);
  assert.deepEqual(maker.events, ["build:18", "sub:19", "build:21"]);
});

test("StatementMaker recognizes the general do-while shape and counts loop starts", () => {
  const maker = LoopStatementMakerHarness.create();
  const loop = block(20, BasicBlock.TYPE_LOOP, 100, 140);
  const bodyBlock = block(21, BasicBlock.TYPE_STATEMENTS, 101, 110);
  const lastIf = block(22, BasicBlock.TYPE_IF, 111, 120);
  const conditionBlock = block(23, BasicBlock.TYPE_CONDITION);
  const nextBlock = block(24, BasicBlock.TYPE_END, 150, 151);
  const condition = new BooleanExpression(120, true);
  const bodyStatements = new Statements(new CommentStatement("body"));
  loop.setSub1(bodyBlock);
  loop.setNext(nextBlock);
  bodyBlock.setNext(lastIf);
  lastIf.getPredecessors().add(bodyBlock);
  lastIf.setCondition(conditionBlock);
  lastIf.setSub1(BasicBlock.LOOP_END);
  lastIf.setNext(BasicBlock.LOOP_START);
  maker.setSubStatements(bodyBlock, bodyStatements);
  maker.setBuilder(conditionBlock, () => maker.push(condition));

  const statements = new Statements();
  maker.runParseLoop(loop, statements);

  const result = statements.getFirst();
  assert.ok(result instanceof DoWhileStatement);
  assert.equal(result.getStatements(), bodyStatements);
  assert.equal(result.getCondition(), condition);
  assert.equal(lastIf.getType(), BasicBlock.TYPE_END);
  assert.equal(conditionBlock.mustInverseCondition(), true);
  assert.deepEqual(maker.events, ["sub:21", "build:23", "build:24"]);

  const countRoot = block(30, BasicBlock.TYPE_IF_ELSE);
  countRoot.setSub1(BasicBlock.LOOP_START);
  countRoot.setSub2(BasicBlock.LOOP_START);
  countRoot.setNext(BasicBlock.LOOP_START);
  assert.equal(maker.count(countRoot), 3);
});

test("StatementMaker handles nested-loop do-while rewrites and infinite-loop fallback", () => {
  const nestedMaker = LoopStatementMakerHarness.create();
  const loop = block(31, BasicBlock.TYPE_LOOP);
  const nestedLoop = block(32, BasicBlock.TYPE_LOOP);
  const nestedBody = block(33, BasicBlock.TYPE_STATEMENTS);
  const lastIf = block(34, BasicBlock.TYPE_IF);
  const conditionBlock = block(35, BasicBlock.TYPE_CONDITION);
  const nextBlock = block(36, BasicBlock.TYPE_END);
  const condition = new BooleanExpression(35, true);
  const retained = new CommentStatement("nested-body");
  const nestedStatements = new Statements(
    retained,
    ContinueStatement.CONTINUE,
  );
  loop.setSub1(nestedLoop);
  loop.setNext(nextBlock);
  nestedLoop.setSub1(nestedBody);
  nestedLoop.setNext(lastIf);
  nestedBody.setNext(BasicBlock.LOOP_END);
  lastIf.getPredecessors().add(nestedLoop);
  lastIf.setCondition(conditionBlock);
  lastIf.setSub1(BasicBlock.LOOP_END);
  lastIf.setNext(BasicBlock.LOOP_START);
  nestedMaker.setSubStatements(nestedBody, nestedStatements);
  nestedMaker.setBuilder(conditionBlock, () => nestedMaker.push(condition));

  const nestedResult = new Statements();
  nestedMaker.runParseLoop(loop, nestedResult);

  const doWhileStatement = nestedResult.getFirst();
  assert.ok(doWhileStatement instanceof DoWhileStatement);
  assert.equal(doWhileStatement.getStatements(), nestedStatements);
  assert.equal(doWhileStatement.getCondition(), condition);
  assert.equal(nestedStatements.size(), 1);
  assert.equal(nestedStatements.getFirst(), retained);
  assert.equal(nestedBody.getNext(), BasicBlock.LOOP_START);

  const infiniteMaker = LoopStatementMakerHarness.create();
  const infiniteLoop = block(37, BasicBlock.TYPE_LOOP);
  const infiniteBody = block(38, BasicBlock.TYPE_STATEMENTS);
  const infiniteNext = block(39, BasicBlock.TYPE_END);
  const infiniteStatements = new Statements(new CommentStatement("infinite"));
  infiniteLoop.setSub1(infiniteBody);
  infiniteLoop.setNext(infiniteNext);
  infiniteBody.setNext(BasicBlock.END);
  infiniteMaker.setSubStatements(infiniteBody, infiniteStatements);

  const infiniteResult = new Statements();
  infiniteMaker.runParseLoop(infiniteLoop, infiniteResult);

  const whileStatement = infiniteResult.getFirst();
  assert.ok(whileStatement instanceof WhileStatement);
  assert.equal(whileStatement.getCondition(), BooleanExpression.TRUE);
  assert.equal(whileStatement.getStatements(), infiniteStatements);
  assert.deepEqual(infiniteMaker.events, ["sub:38", "build:39"]);
});

test("StatementMaker counts loop starts through switch and try branches", () => {
  const maker = LoopStatementMakerHarness.create();
  const switchBlock = block(44, BasicBlock.TYPE_SWITCH);
  switchBlock.setSwitchCases(
    new DefaultList(
      new BasicBlockSwitchCase(1, BasicBlock.LOOP_START),
      new BasicBlockSwitchCase(2, BasicBlock.END),
    ),
  );
  switchBlock.setNext(BasicBlock.LOOP_START);
  assert.equal(maker.count(switchBlock), 2);

  const tryBlock = block(45, BasicBlock.TYPE_TRY);
  tryBlock.setSub1(BasicBlock.LOOP_START);
  tryBlock.addExceptionHandler(null, BasicBlock.LOOP_START);
  tryBlock.setNext(BasicBlock.LOOP_START);
  assert.equal(maker.count(tryBlock), 3);
});

test("StatementMaker synthesizes do-while continue edges in source mutation order", () => {
  const maker = LoopStatementMakerHarness.create();
  const last = block(40, BasicBlock.TYPE_IF);
  const predecessor = block(41, BasicBlock.TYPE_IF);
  const condition = block(42, BasicBlock.TYPE_CONDITION);
  const tail = block(43, BasicBlock.TYPE_STATEMENTS);
  predecessor.setCondition(condition);
  predecessor.setSub1(tail);
  predecessor.setNext(last);
  tail.setNext(BasicBlock.END);
  last.getPredecessors().add(predecessor);

  maker.createContinue(last);

  assert.equal(condition.mustInverseCondition(), true);
  assert.equal(predecessor.getNext(), tail);
  assert.equal(predecessor.getSub1(), BasicBlock.LOOP_START);
  assert.equal(tail.getNext(), last);
  assert.equal(last.getPredecessors().contains(predecessor), false);
  assert.equal(last.getPredecessors().contains(tail), true);
});

test("StatementMaker rewrites loop-end edges once across recursive CFG families", () => {
  const condition = block(50, BasicBlock.TYPE_CONDITION);
  const cycle = block(51, BasicBlock.TYPE_STATEMENTS);
  condition.setBranch(BasicBlock.LOOP_END);
  condition.setNext(cycle);
  cycle.setNext(cycle);
  LoopStatementMakerHarness.rewrite(condition);
  assert.equal(condition.getBranch(), BasicBlock.LOOP_START);
  assert.equal(cycle.getNext(), cycle);

  const ifElse = block(52, BasicBlock.TYPE_IF_ELSE);
  ifElse.setSub1(BasicBlock.END);
  ifElse.setSub2(BasicBlock.LOOP_END);
  ifElse.setNext(BasicBlock.LOOP_END);
  LoopStatementMakerHarness.rewrite(ifElse);
  assert.equal(ifElse.getSub2(), BasicBlock.LOOP_START);
  assert.equal(ifElse.getNext(), BasicBlock.LOOP_START);

  const tryBlock = block(53, BasicBlock.TYPE_TRY);
  const handlerCycle = block(54, BasicBlock.TYPE_STATEMENTS);
  handlerCycle.setNext(handlerCycle);
  tryBlock.addExceptionHandler("java/lang/Exception", BasicBlock.LOOP_END);
  tryBlock.addExceptionHandler(null, handlerCycle);
  const [actualDirectHandler, actualRecursiveHandler] = [
    tryBlock.getExceptionHandlers().get(0),
    tryBlock.getExceptionHandlers().get(1),
  ];
  LoopStatementMakerHarness.rewrite(tryBlock);
  assert.equal(actualDirectHandler.getBasicBlock(), BasicBlock.LOOP_START);
  assert.equal(actualRecursiveHandler.getBasicBlock(), handlerCycle);

  const switchBlock = block(55, BasicBlock.TYPE_SWITCH);
  const switchCycle = block(56, BasicBlock.TYPE_STATEMENTS);
  switchCycle.setNext(switchCycle);
  const directCase = new BasicBlockSwitchCase(1, BasicBlock.LOOP_END);
  const recursiveCase = new BasicBlockSwitchCase(2, switchCycle);
  switchBlock.setSwitchCases(new DefaultList(directCase, recursiveCase));
  LoopStatementMakerHarness.rewrite(switchBlock);
  assert.equal(directCase.getBasicBlock(), BasicBlock.LOOP_START);
  assert.equal(recursiveCase.getBasicBlock(), switchCycle);
});

test("StatementMaker loop rewrite preserves negative-index failure after prior loop mutation", () => {
  const maker = LoopStatementMakerHarness.create();
  const loop = block(60, BasicBlock.TYPE_LOOP);
  const nestedLoop = block(61, BasicBlock.TYPE_LOOP);
  const negativeBody = block(-1, BasicBlock.TYPE_STATEMENTS);
  const lastIf = block(62, BasicBlock.TYPE_IF);
  const condition = block(63, BasicBlock.TYPE_CONDITION);
  const next = block(64, BasicBlock.TYPE_END);
  loop.setSub1(nestedLoop);
  loop.setNext(next);
  nestedLoop.setSub1(negativeBody);
  nestedLoop.setNext(lastIf);
  negativeBody.setNext(BasicBlock.END);
  lastIf.getPredecessors().add(nestedLoop);
  lastIf.setCondition(condition);
  lastIf.setSub1(BasicBlock.LOOP_END);
  lastIf.setNext(BasicBlock.LOOP_START);

  assert.equal(
    errorName(() => maker.runParseLoop(loop, new Statements())),
    "IndexOutOfBoundsException",
  );
  assert.equal(lastIf.getType(), BasicBlock.TYPE_END);
  assert.equal(condition.mustInverseCondition(), true);
});

test("StatementMaker public make preserves finalization order, identities, and null timing", () => {
  const maker = FinalizationStatementMaker.create();
  const start = block(70, BasicBlock.TYPE_END);
  const cfg = {
    getStart(): BasicBlock {
      return start;
    },
  } as ControlFlowGraph;

  const result = maker.make(cfg);

  assert.equal(result.size(), 1);
  assert.ok(result.getFirst() instanceof RecordingCommentStatement);
  assert.deepEqual(maker.events, [
    "push:0",
    "build:70",
    "finally:init",
    "finally:visit:2",
    "statement:MergeTryWithResourcesStatementVisitor",
    "binary:visit:2",
    "pop:1",
    "integer:visit:1",
    "replace:1",
    "jumps:1",
  ]);

  const nullMaker = FinalizationStatementMaker.create();
  assert.equal(
    errorName(() => nullMaker.make(null as never)),
    "NullPointerException",
  );
  assert.deepEqual(nullMaker.events, ["push:0"]);
});
