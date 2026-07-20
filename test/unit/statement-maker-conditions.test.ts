import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import type { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantNameAndType.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { TernaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TernaryOperatorExpression.ts";
import { AssertStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/AssertStatement.ts";
import { IfElseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfElseStatement.ts";
import { IfStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ThrowStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ThrowStatement.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import type { ByteCodeParser } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeParser.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { StatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/StatementMaker.ts";
import type { WatchDog } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/WatchDog.ts";

interface ConditionMethods {
  makeStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void;
  parseIf(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void;
}

class InspectableStatementMaker extends StatementMaker {
  public readonly events: string[] = [];
  private readonly expressions = new Map<BasicBlock, Expression>();
  private readonly byteCodeStatements = new Map<BasicBlock, Statement>();
  private readonly nestedStatements = new Map<BasicBlock, Statements>();
  private readonly nestedEffects = new Map<BasicBlock, () => void>();

  public static create(internalTypeName = "sample/Owner"): InspectableStatementMaker {
    const maker = Object.create(
      InspectableStatementMaker.prototype,
    ) as InspectableStatementMaker;
    Object.defineProperty(maker, "events", { value: [], writable: false });
    Object.defineProperty(maker, "expressions", { value: new Map() });
    Object.defineProperty(maker, "byteCodeStatements", { value: new Map() });
    Object.defineProperty(maker, "nestedStatements", { value: new Map() });
    Object.defineProperty(maker, "nestedEffects", { value: new Map() });
    maker.stack = new DefaultStack<Expression>();
    maker.internalTypeName = internalTypeName;
    maker.localVariableMaker = {} as LocalVariableMaker;
    maker.byteCodeParser = {} as ByteCodeParser;
    maker.typeBounds = new Map();
    maker.typeMaker = {
      isAssignable(): boolean {
        return false;
      },
    } as never;
    return maker;
  }

  public setExpression(block: BasicBlock, expression: Expression): void {
    this.expressions.set(block, expression);
  }

  public setByteCodeStatement(block: BasicBlock, statement: Statement): void {
    this.byteCodeStatements.set(block, statement);
  }

  public setNested(
    block: BasicBlock,
    statements: Statements,
    effect?: () => void,
  ): void {
    this.nestedStatements.set(block, statements);
    if (effect !== undefined) {
      this.nestedEffects.set(block, effect);
    }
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

  public runMakeStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    const method = (StatementMaker.prototype as unknown as ConditionMethods)
      .makeStatements;
    method.call(this, watchdog, basicBlock, statements, jumps);
  }

  public runParseIf(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    const method = (StatementMaker.prototype as unknown as ConditionMethods)
      .parseIf;
    method.call(this, watchdog, basicBlock, statements, jumps);
  }

  protected override makeExpression(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    _statements: Statements,
    _jumps: Statements,
  ): Expression {
    this.events.push(`expression:${basicBlock.getIndex()}`);
    const expression = this.expressions.get(basicBlock);
    assert.ok(expression !== undefined);
    return expression;
  }

  protected override makeSubStatements(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    _statements: Statements,
    _jumps: Statements,
    _updateBasicBlock?: BasicBlock | null,
  ): Statements {
    this.events.push(`sub:${basicBlock.getIndex()}:stack=${this.stack.size()}`);
    this.nestedEffects.get(basicBlock)?.();
    const statements = this.nestedStatements.get(basicBlock);
    assert.ok(statements !== undefined);
    return statements;
  }

  protected override parseByteCode(
    basicBlock: BasicBlock,
    statements: Statements,
  ): void {
    this.events.push(
      `bytecode:${basicBlock.getIndex()}:inverse=${basicBlock.mustInverseCondition()}`,
    );
    const expression = this.expressions.get(basicBlock);
    if (expression !== undefined) {
      this.stack.push(expression);
    }
    const statement = this.byteCodeStatements.get(basicBlock);
    if (statement !== undefined) {
      statements.add(statement);
    }
  }
}

function recordingWatchDog(events: string[]): WatchDog {
  return {
    check(parent: BasicBlock, child: BasicBlock): void {
      events.push(`check:${parent.getIndex()}->${child.getIndex()}`);
    },
  } as WatchDog;
}

function createGraph(assertCondition = false): ControlFlowGraph {
  let constants: ConstantPool | null = null;
  const code = new Uint8Array(64);

  if (assertCondition) {
    const values: Array<Constant | null> = new Array(7).fill(null);
    values[1] = new ConstantMemberRef(2, 3);
    values[2] = new ConstantClass(4);
    values[3] = new ConstantNameAndType(5, 6);
    values[4] = new ConstantUtf8("sample/Owner");
    values[5] = new ConstantUtf8("$assertionsDisabled");
    values[6] = new ConstantUtf8("Z");
    constants = new ConstantPool(values);
    code[0] = 178;
    code[1] = 0;
    code[2] = 1;
  }

  const attributes = new Map([["Code", new AttributeCode(2, 2, code, [], new Map())]]);
  const graph = new ControlFlowGraph(
    new Method(0, "test", "()V", attributes, constants),
  );
  graph.setOffsetToLineNumbers(Array.from({ length: 64 }, (_, index) => 100 + index));
  return graph;
}

function block(
  graph: ControlFlowGraph,
  index: number,
  type: number,
  offset = index,
): BasicBlock {
  return new BasicBlock(graph, index, type, offset, offset + 3, false);
}

function integer(value: number, lineNumber = 10): IntegerConstantExpression {
  return new IntegerConstantExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    value,
  );
}

function boolean(value: boolean, lineNumber = 10): BooleanExpression {
  return new BooleanExpression(lineNumber, value);
}

test("StatementMaker composes condition operands in source order", () => {
  const graph = createGraph();
  const maker = InspectableStatementMaker.create();
  const condition = block(graph, 1, BasicBlock.TYPE_CONDITION);
  const leftBlock = block(graph, 2, BasicBlock.TYPE_END);
  const rightBlock = block(graph, 3, BasicBlock.TYPE_END);
  const left = integer(1);
  const right = integer(2);
  condition.setSub1(leftBlock);
  condition.setSub2(rightBlock);
  maker.setExpression(leftBlock, left);
  maker.setExpression(rightBlock, right);

  maker.runMakeStatements(
    recordingWatchDog(maker.events),
    condition,
    new Statements(),
    new Statements(),
  );

  assert.deepEqual(maker.events, [
    "expression:2",
    "expression:3",
    "bytecode:1:inverse=false",
  ]);
  assert.equal(maker.pop(), right);
  assert.equal(maker.pop(), left);
});

test("StatementMaker builds OR and AND expressions with Java priorities", () => {
  const graph = createGraph();
  const maker = InspectableStatementMaker.create();
  const leftBlock = block(graph, 2, BasicBlock.TYPE_END);
  const rightBlock = block(graph, 3, BasicBlock.TYPE_END);
  const left = boolean(true, 102);
  const right = boolean(false, 103);
  maker.setExpression(leftBlock, left);
  maker.setExpression(rightBlock, right);

  for (const [type, operator, priority] of [
    [BasicBlock.TYPE_CONDITION_OR, "||", 14],
    [BasicBlock.TYPE_CONDITION_AND, "&&", 13],
  ] as const) {
    maker.events.length = 0;
    const parent = block(graph, type === BasicBlock.TYPE_CONDITION_OR ? 4 : 5, type);
    parent.setSub1(leftBlock);
    parent.setSub2(rightBlock);

    maker.runMakeStatements(
      recordingWatchDog(maker.events),
      parent,
      new Statements(),
      new Statements(),
    );

    const expression = maker.pop();
    assert.ok(expression instanceof BinaryOperatorExpression);
    assert.equal(expression.getLineNumber(), 100 + parent.getFromOffset());
    assert.equal(expression.getType(), PrimitiveType.TYPE_BOOLEAN);
    assert.equal(expression.getLeftExpression(), left);
    assert.equal(expression.getOperator(), operator);
    assert.equal(expression.getRightExpression(), right);
    assert.equal(expression.getPriority(), priority);
    assert.deepEqual(maker.events, [
      `check:${parent.getIndex()}->2`,
      "expression:2",
      `check:${parent.getIndex()}->3`,
      "expression:3",
    ]);
  }
});

test("StatementMaker restores the condition stack between if-else branches", () => {
  const graph = createGraph();
  const maker = InspectableStatementMaker.create();
  const parent = block(graph, 1, BasicBlock.TYPE_IF_ELSE);
  const conditionBlock = block(graph, 2, BasicBlock.TYPE_CONDITION);
  const thenBlock = block(graph, 3, BasicBlock.TYPE_END);
  const elseBlock = block(graph, 4, BasicBlock.TYPE_END);
  const nextBlock = block(graph, 5, BasicBlock.TYPE_CONDITION);
  const condition = boolean(true, 102);
  const nextExpression = integer(9);
  const stackPrefix = integer(0);
  const leaked = integer(8);
  const thenStatement = new ReturnExpressionStatement(integer(1));
  const elseStatement = new ReturnExpressionStatement(integer(2));

  parent.setCondition(conditionBlock);
  parent.setSub1(thenBlock);
  parent.setSub2(elseBlock);
  parent.setNext(nextBlock);
  maker.setExpression(conditionBlock, condition);
  maker.setExpression(nextBlock, nextExpression);
  maker.setNested(thenBlock, new Statements(thenStatement), () => maker.push(leaked));
  maker.setNested(elseBlock, new Statements(elseStatement));
  maker.push(stackPrefix);
  const statements = new Statements();

  maker.runMakeStatements(
    recordingWatchDog(maker.events),
    parent,
    statements,
    new Statements(),
  );

  const statement = statements.getFirst();
  assert.ok(statement instanceof IfElseStatement);
  assert.equal(statement.getCondition(), condition);
  assert.equal(statement.getStatements().getFirst(), thenStatement);
  assert.equal(statement.getElseStatements().getFirst(), elseStatement);
  assert.equal(maker.stackSize(), 2);
  assert.equal(maker.pop(), nextExpression);
  assert.equal(maker.pop(), stackPrefix);
  assert.deepEqual(maker.events, [
    "check:1->2",
    "bytecode:2:inverse=false",
    "check:1->3",
    "sub:3:stack=1",
    "check:1->4",
    "sub:4:stack=1",
    "check:1->5",
    "bytecode:5:inverse=false",
  ]);
});

test("StatementMaker retains loop-sentinel branch stack changes", () => {
  const graph = createGraph();
  const maker = InspectableStatementMaker.create();
  const parent = block(graph, 1, BasicBlock.TYPE_IF_ELSE);
  const conditionBlock = block(graph, 2, BasicBlock.TYPE_CONDITION);
  const thenBlock = block(graph, 3, BasicBlock.TYPE_END);
  parent.setCondition(conditionBlock);
  parent.setSub1(thenBlock);
  parent.setSub2(BasicBlock.LOOP_END);
  parent.setNext(BasicBlock.END);
  maker.setExpression(conditionBlock, boolean(true));
  maker.setNested(thenBlock, new Statements(), () => maker.push(integer(7)));
  maker.setNested(BasicBlock.LOOP_END, new Statements());
  maker.push(integer(0));

  maker.runMakeStatements(
    recordingWatchDog(maker.events),
    parent,
    new Statements(),
    new Statements(),
  );

  assert.equal(maker.stackSize(), 2);
  assert.ok(
    maker.events.some(
      (event) => event.startsWith("sub:") && event.endsWith("stack=2"),
    ),
  );
});

test("StatementMaker folds matching if-return pairs into one ternary return", () => {
  const graph = createGraph();
  const maker = InspectableStatementMaker.create();
  const parent = block(graph, 1, BasicBlock.TYPE_IF);
  const conditionBlock = block(graph, 2, BasicBlock.TYPE_CONDITION);
  const thenBlock = block(graph, 3, BasicBlock.TYPE_END);
  const nextBlock = block(graph, 4, BasicBlock.TYPE_CONDITION);
  const condition = boolean(true, 30);
  const trueExpression = integer(1, 20);
  const falseExpression = integer(2, 20);
  parent.setCondition(conditionBlock);
  parent.setSub1(thenBlock);
  parent.setNext(nextBlock);
  maker.setExpression(conditionBlock, condition);
  maker.setNested(
    thenBlock,
    new Statements(new ReturnExpressionStatement(20, trueExpression)),
    () => maker.push(integer(99)),
  );
  maker.setByteCodeStatement(
    nextBlock,
    new ReturnExpressionStatement(20, falseExpression),
  );
  maker.push(integer(0));
  const statements = new Statements();

  maker.runParseIf(
    recordingWatchDog(maker.events),
    parent,
    statements,
    new Statements(),
  );

  assert.equal(statements.size(), 1);
  const statement = statements.getFirst();
  assert.ok(statement instanceof ReturnExpressionStatement);
  assert.equal(statement.getLineNumber(), 20);
  const expression = statement.getExpression();
  assert.ok(expression instanceof TernaryOperatorExpression);
  assert.equal(expression.getLineNumber(), 20);
  assert.equal(expression.getCondition(), condition);
  assert.equal(expression.getTrueExpression(), trueExpression);
  assert.equal(expression.getFalseExpression(), falseExpression);
  assert.equal(maker.stackSize(), 1);
});

test("StatementMaker retains an if when return folding line gates fail", () => {
  const graph = createGraph();
  const maker = InspectableStatementMaker.create();
  const parent = block(graph, 1, BasicBlock.TYPE_IF);
  const conditionBlock = block(graph, 2, BasicBlock.TYPE_CONDITION);
  const thenBlock = block(graph, 3, BasicBlock.TYPE_END);
  const nextBlock = block(graph, 4, BasicBlock.TYPE_CONDITION);
  parent.setCondition(conditionBlock);
  parent.setSub1(thenBlock);
  parent.setNext(nextBlock);
  maker.setExpression(conditionBlock, boolean(true, 10));
  maker.setNested(
    thenBlock,
    new Statements(new ReturnExpressionStatement(20, integer(1, 20))),
  );
  maker.setByteCodeStatement(
    nextBlock,
    new ReturnExpressionStatement(21, integer(2, 21)),
  );
  const statements = new Statements();

  maker.runParseIf(
    recordingWatchDog(maker.events),
    parent,
    statements,
    new Statements(),
  );

  assert.equal(statements.size(), 2);
  assert.ok(statements.get(0) instanceof IfStatement);
  assert.ok(statements.get(1) instanceof ReturnExpressionStatement);
});

test("StatementMaker recognizes direct assertions and extracts one message", () => {
  const graph = createGraph(true);
  const maker = InspectableStatementMaker.create();
  const parent = block(graph, 1, BasicBlock.TYPE_IF, 10);
  const conditionBlock = block(graph, 2, BasicBlock.TYPE_CONDITION, 0);
  const thenBlock = block(graph, 3, BasicBlock.TYPE_END, 20);
  const nextBlock = block(graph, 4, BasicBlock.TYPE_CONDITION, 30);
  const nextExpression = integer(9, 130);
  const message = new StringConstantExpression(120, "boom");
  const newExpression = new NewExpression(
    120,
    new ObjectType("java/lang/AssertionError", "java.lang.AssertionError", "AssertionError"),
    "(Ljava/lang/Object;)V",
  );
  newExpression.setParameters(message);
  parent.setCondition(conditionBlock);
  parent.setSub1(thenBlock);
  parent.setNext(nextBlock);
  maker.setNested(
    thenBlock,
    new Statements(new ThrowStatement(newExpression)),
  );
  maker.setExpression(nextBlock, nextExpression);
  const statements = new Statements();

  maker.runParseIf(
    recordingWatchDog(maker.events),
    parent,
    statements,
    new Statements(),
  );

  const statement = statements.getFirst();
  assert.ok(statement instanceof AssertStatement);
  const condition = statement.getCondition();
  assert.ok(condition instanceof BooleanExpression);
  assert.equal(condition.getLineNumber(), 100);
  assert.equal(condition.isFalse(), true);
  assert.equal(statement.getMessage(), message);
  assert.equal(maker.pop(), nextExpression);
  assert.deepEqual(maker.events, [
    "sub:3:stack=0",
    "bytecode:4:inverse=false",
  ]);
});

test("StatementMaker inverts the non-synthetic half of compound assertions", () => {
  const graph = createGraph(true);
  const maker = InspectableStatementMaker.create();
  const parent = block(graph, 1, BasicBlock.TYPE_IF, 10);
  const compound = block(graph, 2, BasicBlock.TYPE_CONDITION_AND, 10);
  const synthetic = block(graph, 3, BasicBlock.TYPE_CONDITION, 0);
  const actual = block(graph, 4, BasicBlock.TYPE_CONDITION, 20);
  const thenBlock = block(graph, 5, BasicBlock.TYPE_END, 30);
  const condition = boolean(true, 120);
  compound.setSub1(synthetic);
  compound.setSub2(actual);
  parent.setCondition(compound);
  parent.setSub1(thenBlock);
  parent.setNext(BasicBlock.END);
  maker.setExpression(actual, condition);
  maker.setNested(thenBlock, new Statements(new ThrowStatement(integer(1))));
  const statements = new Statements();

  maker.runParseIf(
    recordingWatchDog(maker.events),
    parent,
    statements,
    new Statements(),
  );

  const statement = statements.getFirst();
  assert.ok(statement instanceof AssertStatement);
  assert.equal(statement.getCondition(), condition);
  assert.equal(actual.mustInverseCondition(), true);
  assert.deepEqual(maker.events, [
    "bytecode:4:inverse=true",
    "sub:5:stack=0",
  ]);
});
