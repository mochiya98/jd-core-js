import assert from "node:assert/strict";
import test from "node:test";

import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { NewArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewArray.ts";
import { NewInitializedArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewInitializedArray.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { StatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/StatementVisitor.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import type { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ClassFileMonitorEnterStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileMonitorEnterStatement.ts";
import type { ByteCodeParser } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeParser.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { StatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/StatementMaker.ts";
import type { WatchDog } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/WatchDog.ts";

type Builder = (
  watchdog: WatchDog,
  basicBlock: BasicBlock,
  statements: Statements,
  jumps: Statements,
) => void;

class InspectableStatementMaker extends StatementMaker {
  private builder: Builder = () => {};

  public static create(
    localVariableMaker: LocalVariableMaker = {} as LocalVariableMaker,
    byteCodeParser: ByteCodeParser = {} as ByteCodeParser,
  ): InspectableStatementMaker {
    const maker = Object.create(
      InspectableStatementMaker.prototype,
    ) as InspectableStatementMaker;
    maker.stack = new DefaultStack<Expression>();
    maker.localVariableMaker = localVariableMaker;
    maker.byteCodeParser = byteCodeParser;
    return maker;
  }

  public setBuilder(builder: Builder): void {
    this.builder = builder;
  }

  protected override makeStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void {
    this.builder(watchdog, basicBlock, statements, jumps);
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

  public runMakeSubStatements(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
    updateBasicBlock?: BasicBlock | null,
  ): Statements {
    return arguments.length === 5
      ? this.makeSubStatements(
          watchdog,
          basicBlock,
          statements,
          jumps,
          updateBasicBlock as BasicBlock | null,
        )
      : this.makeSubStatements(watchdog, basicBlock, statements, jumps);
  }

  public runMakeExpression(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): Expression {
    return this.makeExpression(watchdog, basicBlock, statements, jumps);
  }

  public runParseByteCode(
    basicBlock: BasicBlock,
    statements: Statements,
  ): void {
    this.parseByteCode(basicBlock, statements);
  }

  public runReplacePreOperatorWithPostOperator(statements: Statements): void {
    this.replacePreOperatorWithPostOperator(statements);
  }
}

class PredicateExpressionStatement extends BaseStatement implements Statement {
  private readonly expression: Expression;
  public getExpressionCalls = 0;

  public constructor(expression: Expression) {
    super();
    this.expression = expression;
  }

  public override getExpression(): Expression {
    this.getExpressionCalls++;
    return this.expression;
  }

  public override isExpressionStatement(): boolean {
    return true;
  }

  public override accept(_visitor: StatementVisitor): void {}
}

class CountingPreOperatorExpression extends PreOperatorExpression {
  public getExpressionCalls = 0;

  public override getExpression(): Expression {
    this.getExpressionCalls++;
    return super.getExpression();
  }
}

function block(name: string): BasicBlock {
  return { name } as unknown as BasicBlock;
}

function watchdog(): WatchDog {
  return { name: "watchdog" } as unknown as WatchDog;
}

function integer(value: number, lineNumber = 10): IntegerConstantExpression {
  return new IntegerConstantExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    value,
  );
}

function local(name: string, lineNumber: number): LocalVariableReferenceExpression {
  return new LocalVariableReferenceExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    name,
  );
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("StatementMaker normalizes standalone and returned pre-increments", () => {
  const expressionOperand = local("i", 17);
  const returnOperand = local("j", 18);
  const expressionStatement = new ExpressionStatement(
    new PreOperatorExpression(17, "++", expressionOperand),
  );
  const returnStatement = new ReturnExpressionStatement(
    18,
    new PreOperatorExpression(18, "--", returnOperand),
  );
  const retained = new PreOperatorExpression(19, "!", local("flag", 19));
  const retainedStatement = new ExpressionStatement(retained);
  const statements = new Statements(
    expressionStatement,
    returnStatement,
    retainedStatement,
  );

  InspectableStatementMaker.create().runReplacePreOperatorWithPostOperator(
    statements,
  );

  const normalizedExpression = expressionStatement.getExpression();
  assert.ok(normalizedExpression instanceof PostOperatorExpression);
  assert.equal(normalizedExpression.getLineNumber(), 17);
  assert.equal(normalizedExpression.getOperator(), "++");
  assert.equal(normalizedExpression.getExpression(), expressionOperand);

  const normalizedReturn = returnStatement.getExpression();
  assert.ok(normalizedReturn instanceof PostOperatorExpression);
  assert.equal(normalizedReturn.getLineNumber(), 18);
  assert.equal(normalizedReturn.getOperator(), "--");
  assert.equal(normalizedReturn.getExpression(), returnOperand);
  assert.equal(retainedStatement.getExpression(), retained);
});

test("StatementMaker preserves nominal cast and null failure boundaries during normalization", () => {
  const malformedExpression = new CountingPreOperatorExpression(
    20,
    "++",
    local("i", 20),
  );
  const malformed = new PredicateExpressionStatement(malformedExpression);
  assert.equal(
    errorName(() =>
      InspectableStatementMaker.create().runReplacePreOperatorWithPostOperator(
        new Statements(malformed),
      ),
    ),
    "ClassCastException",
  );
  assert.equal(malformed.getExpressionCalls, 2);
  assert.equal(malformedExpression.getExpressionCalls, 0);

  const nullable = new ExpressionStatement(null);
  assert.equal(
    errorName(() =>
      InspectableStatementMaker.create().runReplacePreOperatorWithPostOperator(
        new Statements(nullable),
      ),
    ),
    "NullPointerException",
  );
});

test("StatementMaker transfers monitor-enter statements around nested local-variable frames", () => {
  const events: string[] = [];
  let pushedStatements: Statements | null = null;
  const localVariableMaker = {
    pushFrame(statements: Statements): void {
      pushedStatements = statements;
      events.push(`push:${statements.size()}`);
    },
    popFrame(): void {
      events.push("pop");
    },
  } as unknown as LocalVariableMaker;
  const maker = InspectableStatementMaker.create(localVariableMaker);
  const parentPrefix = new ExpressionStatement(integer(1));
  const monitor = new ClassFileMonitorEnterStatement(integer(2));
  const parent = new Statements(parentPrefix, monitor);
  const jumps = new Statements();
  const currentBlock = block("current");
  const currentWatchdog = watchdog();
  const nestedOperand = local("nested", 21);
  const nestedStatement = new ExpressionStatement(
    new PreOperatorExpression(21, "++", nestedOperand),
  );

  maker.setBuilder((seenWatchdog, seenBlock, subStatements, seenJumps) => {
    assert.equal(seenWatchdog, currentWatchdog);
    assert.equal(seenBlock, currentBlock);
    assert.equal(seenJumps, jumps);
    assert.equal(subStatements, pushedStatements);
    assert.equal(parent.size(), 1);
    assert.equal(subStatements.getFirst(), monitor);
    events.push(`build:${subStatements.size()}`);
    subStatements.add(nestedStatement);
  });

  const nested = maker.runMakeSubStatements(
    currentWatchdog,
    currentBlock,
    parent,
    jumps,
  );

  assert.deepEqual(events, ["push:1", "build:1", "pop"]);
  assert.equal(parent.size(), 2);
  assert.equal(parent.getFirst(), parentPrefix);
  assert.equal(parent.getLast(), monitor);
  assert.equal(nested.size(), 1);
  assert.equal(nested.getFirst(), nestedStatement);
  assert.ok(nestedStatement.getExpression() instanceof PostOperatorExpression);
});

test("StatementMaker leaves source-ordered partial mutation when nested construction fails", () => {
  const events: string[] = [];
  const pushedStatements: Statements[] = [];
  const localVariableMaker = {
    pushFrame(statements: Statements): void {
      pushedStatements.push(statements);
      events.push("push");
    },
    popFrame(): void {
      events.push("pop");
    },
  } as unknown as LocalVariableMaker;
  const maker = InspectableStatementMaker.create(localVariableMaker);
  const monitor = new ClassFileMonitorEnterStatement(integer(3));
  const parent = new Statements(monitor);
  maker.setBuilder(() => {
    events.push("build");
    throw Object.assign(new Error(), { name: "ScriptFailure" });
  });

  assert.equal(
    errorName(() =>
      maker.runMakeSubStatements(
        watchdog(),
        block("current"),
        parent,
        new Statements(),
      ),
    ),
    "ScriptFailure",
  );
  assert.deepEqual(events, ["push", "build"]);
  assert.equal(parent.isEmpty(), true);
  assert.equal(pushedStatements.length, 1);
  assert.equal(pushedStatements[0]?.getFirst(), monitor);
});

test("StatementMaker appends an optional update block through a second frame", () => {
  const current = block("current");
  const update = block("update");
  const events: string[] = [];
  const localVariableMaker = {
    pushFrame(statements: Statements): void {
      events.push(`push:${statements.size()}`);
    },
    popFrame(): void {
      events.push("pop");
    },
  } as unknown as LocalVariableMaker;
  const maker = InspectableStatementMaker.create(localVariableMaker);
  const first = new ExpressionStatement(integer(1));
  const second = new ExpressionStatement(integer(2));
  maker.setBuilder((_watchdog, basicBlock, statements) => {
    events.push(basicBlock === current ? "current" : "update");
    statements.add(basicBlock === current ? first : second);
  });

  const result = maker.runMakeSubStatements(
    watchdog(),
    current,
    new Statements(),
    new Statements(),
    update,
  );

  assert.deepEqual(events, [
    "push:0",
    "current",
    "pop",
    "push:0",
    "update",
    "pop",
  ]);
  assert.equal(result.size(), 2);
  assert.equal(result.get(0), first);
  assert.equal(result.get(1), second);
});

test("StatementMaker returns the exact Kotlin fallback when no expression is produced", () => {
  const maker = InspectableStatementMaker.create();
  maker.setBuilder(() => {});

  const result = maker.runMakeExpression(
    watchdog(),
    block("empty"),
    new Statements(),
    new Statements(),
  );

  assert.ok(result instanceof StringConstantExpression);
  assert.equal(result.getStringValue(), "JD-Core does not support Kotlin");
});

test("StatementMaker pops only the produced expression and retains lower stack identity", () => {
  const maker = InspectableStatementMaker.create();
  const retained = integer(7);
  const produced = integer(8);
  maker.push(retained);
  maker.setBuilder(() => maker.push(produced));

  const result = maker.runMakeExpression(
    watchdog(),
    block("expression"),
    new Statements(),
    new Statements(),
  );

  assert.equal(result, produced);
  assert.equal(maker.stackSize(), 1);
  assert.equal(maker.pop(), retained);
});

test("StatementMaker folds a trailing multi-assignment by right-expression identity", () => {
  const maker = InspectableStatementMaker.create();
  const produced = integer(9);
  const assignment = new BinaryOperatorExpression(
    22,
    PrimitiveType.TYPE_INT,
    local("target", 22),
    "=",
    produced,
    16,
  );
  const prefix = new ExpressionStatement(integer(1));
  const statements = new Statements(prefix);
  maker.setBuilder((_watchdog, _block, targetStatements) => {
    targetStatements.add(new ExpressionStatement(assignment));
    maker.push(produced);
  });

  const result = maker.runMakeExpression(
    watchdog(),
    block("assignment"),
    statements,
    new Statements(),
  );

  assert.equal(result, assignment);
  assert.equal(statements.size(), 1);
  assert.equal(statements.getFirst(), prefix);
});

test("StatementMaker recovers initialized arrays from trailing element assignments", () => {
  const maker = InspectableStatementMaker.create();
  const arrayType = PrimitiveType.TYPE_INT.createType(1);
  const newArray = new NewArray(23, arrayType, integer(1, 23));
  const assignment = new BinaryOperatorExpression(
    23,
    PrimitiveType.TYPE_INT,
    new ArrayExpression(23, newArray, integer(0, 23)),
    "=",
    integer(42, 23),
    16,
  );
  const statements = new Statements();
  maker.setBuilder((_watchdog, _block, targetStatements) => {
    targetStatements.add(new ExpressionStatement(assignment));
    maker.push(newArray);
  });

  const result = maker.runMakeExpression(
    watchdog(),
    block("array"),
    statements,
    new Statements(),
  );

  assert.ok(result instanceof NewInitializedArray);
  assert.equal(result.getLineNumber(), 23);
  assert.equal(result.getType(), arrayType);
  assert.equal(result.getArrayInitializer().size(), 1);
  const initializer = result.getArrayInitializer().getFirst();
  assert.ok(initializer instanceof ExpressionVariableInitializer);
  assert.equal(initializer.getExpression().getIntegerValue(), 42);
  assert.equal(statements.isEmpty(), true);
});

test("StatementMaker delegates bytecode parsing with shared identities", () => {
  const calls: unknown[][] = [];
  const byteCodeParser = {
    parse(
      basicBlock: BasicBlock,
      statements: Statements,
      stack: DefaultStack<Expression>,
    ): void {
      calls.push([basicBlock, statements, stack]);
      stack.push(integer(99));
    },
  } as unknown as ByteCodeParser;
  const maker = InspectableStatementMaker.create(
    {} as LocalVariableMaker,
    byteCodeParser,
  );
  const currentBlock = block("bytecode");
  const statements = new Statements();

  maker.runParseByteCode(currentBlock, statements);

  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.[0], currentBlock);
  assert.equal(calls[0]?.[1], statements);
  assert.equal(maker.stackSize(), 1);
  assert.equal(maker.pop().getIntegerValue(), 99);
});

test("StatementMaker preserves NO_EXPRESSION and nullable operator source behavior", () => {
  const maker = InspectableStatementMaker.create();
  const produced = integer(11);
  const statements = new Statements(
    new ExpressionStatement(NoExpression.NO_EXPRESSION),
  );
  maker.setBuilder(() => maker.push(produced));
  assert.equal(
    maker.runMakeExpression(
      watchdog(),
      block("sentinel"),
      statements,
      new Statements(),
    ),
    produced,
  );
  assert.equal(statements.size(), 1);

  const nullableOperator = new PreOperatorExpression(
    24,
    null as unknown as string,
    local("i", 24),
  );
  const nullableStatement = new ExpressionStatement(nullableOperator);
  maker.runReplacePreOperatorWithPostOperator(
    new Statements(nullableStatement),
  );
  assert.equal(nullableStatement.getExpression(), nullableOperator);
});
