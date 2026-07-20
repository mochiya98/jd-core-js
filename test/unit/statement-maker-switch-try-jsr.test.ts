import assert from "node:assert/strict";
import test from "node:test";

import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import { ThrowStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ThrowStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import {
  SwitchStatement,
  type SwitchStatementBlock,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import { SynchronizedStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/SynchronizedStatement.ts";
import { TryStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileMonitorEnterStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileMonitorEnterStatement.ts";
import { ClassFileMonitorExitStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileMonitorExitStatement.ts";
import {
  ClassFileTryStatement,
  ClassFileTryStatementCatchClause,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileTryStatement.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { StatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/StatementMaker.ts";
import type { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import type { WatchDog } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/WatchDog.ts";
import { SearchFirstLineNumberVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SearchFirstLineNumberVisitor.ts";

function block(
  index: number,
  type: number,
  fromOffset = index,
  toOffset = index + 1,
  graph: ControlFlowGraph | null = null,
): BasicBlock {
  return new BasicBlock(graph, index, type, fromOffset, toOffset, false);
}

function integer(value: number): IntegerConstantExpression {
  return new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, value);
}

function assignment(
  left: Expression,
  right: Expression,
  type = ObjectType.TYPE_OBJECT,
): BinaryOperatorExpression {
  return new BinaryOperatorExpression(10, type, left, "=", right, 16);
}

function reference(
  localVariable: AbstractLocalVariable,
  lineNumber = 10,
): ClassFileLocalVariableReferenceExpression {
  return new ClassFileLocalVariableReferenceExpression(
    lineNumber,
    0,
    localVariable,
  );
}

function localVariable(
  index: number,
  type: ObjectType = ObjectType.TYPE_OBJECT,
  name = `v${String(index)}`,
): ObjectLocalVariable {
  return new ObjectLocalVariable(
    null as unknown as TypeMaker,
    index,
    0,
    type,
    name,
  );
}

function commentText(statement: Statement): string | null {
  assert.ok(statement instanceof CommentStatement);
  return statement.getText();
}

interface StatementMakerMethods {
  parseSwitch(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void;
  parseTry(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
    jsr: boolean,
    eclipse: boolean,
  ): void;
  parseJSR(
    watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    jumps: Statements,
  ): void;
  removeExceptionReference(statements: Statements): void;
}

class InspectableStatementMaker extends StatementMaker {
  public readonly events: string[] = [];
  private readonly subStatements = new Map<BasicBlock, Statements>();
  private readonly builders = new Map<BasicBlock, (statements: Statements) => void>();
  private switchStatement: SwitchStatement | null = null;

  private constructor() {
    super(null as never, null as never, null as never);
  }

  public static create(): InspectableStatementMaker {
    const maker = Object.create(
      InspectableStatementMaker.prototype,
    ) as InspectableStatementMaker;
    Object.defineProperty(maker, "events", { value: [] });
    Object.defineProperty(maker, "subStatements", { value: new Map() });
    Object.defineProperty(maker, "builders", { value: new Map() });
    maker.stack = new DefaultStack<Expression>();
    maker.majorVersion = 50;
    maker.typeBounds = new Map();
    maker.bodyDeclaration = {} as never;
    maker.searchFirstLineNumberVisitor = new SearchFirstLineNumberVisitor();
    maker.typeMaker = {
      makeFromInternalTypeName(name: string): ObjectType {
        return new ObjectType(name, name.replaceAll("/", "."), name.slice(name.lastIndexOf("/") + 1));
      },
    } as TypeMaker;
    maker.localVariableMaker = {
      pushFrame(): void {},
      popFrame(): void {},
      removeLocalVariable(): void {},
    } as unknown as LocalVariableMaker;
    maker.switchStatement = null;
    return maker;
  }

  public setMajorVersion(value: number): void {
    this.majorVersion = value;
  }

  public setLocalVariableMaker(value: LocalVariableMaker): void {
    this.localVariableMaker = value;
  }

  public setTypeMaker(value: TypeMaker): void {
    this.typeMaker = value;
  }

  public setSwitchStatement(value: SwitchStatement): void {
    this.switchStatement = value;
  }

  public setSubStatements(blockValue: BasicBlock, statements: Statements): void {
    this.subStatements.set(blockValue, statements);
  }

  public setBuilder(
    blockValue: BasicBlock,
    builder: (statements: Statements) => void,
  ): void {
    this.builders.set(blockValue, builder);
  }

  public push(expression: Expression): void {
    this.stack.push(expression);
  }

  public stackSize(): number {
    return this.stack.size();
  }

  public removeFinallyFlag(): boolean {
    return this.removeFinallyStatementsFlag;
  }

  public mergeResourcesFlag(): boolean {
    return this.mergeTryWithResourcesStatementFlag;
  }

  public runSwitch(
    basicBlock: BasicBlock,
    statements: Statements,
    jumps = new Statements(),
  ): void {
    const method = (StatementMaker.prototype as unknown as StatementMakerMethods)
      .parseSwitch;
    method.call(this, {} as WatchDog, basicBlock, statements, jumps);
  }

  public runTry(
    basicBlock: BasicBlock,
    statements: Statements,
    jsr: boolean,
    eclipse: boolean,
  ): void {
    const method = (StatementMaker.prototype as unknown as StatementMakerMethods)
      .parseTry;
    method.call(
      this,
      {} as WatchDog,
      basicBlock,
      statements,
      new Statements(),
      jsr,
      eclipse,
    );
  }

  public runJSR(basicBlock: BasicBlock, statements: Statements): void {
    const method = (StatementMaker.prototype as unknown as StatementMakerMethods)
      .parseJSR;
    method.call(this, {} as WatchDog, basicBlock, statements, new Statements());
  }

  public removeException(statements: Statements): void {
    const method = (StatementMaker.prototype as unknown as StatementMakerMethods)
      .removeExceptionReference;
    method.call(this, statements);
  }

  protected override parseByteCode(
    basicBlock: BasicBlock,
    statements: Statements,
  ): void {
    this.events.push(`bytecode:${basicBlock.getIndex()}`);
    if (this.switchStatement !== null) {
      statements.add(this.switchStatement);
      this.switchStatement = null;
    }
  }

  protected override makeStatements(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    statements: Statements,
    _jumps: Statements,
  ): void {
    this.events.push(
      `build:${basicBlock.getIndex()}:stack=${String(this.stack.size())}`,
    );
    this.builders.get(basicBlock)?.(statements);
  }

  protected override makeSubStatements(
    _watchdog: WatchDog,
    basicBlock: BasicBlock,
    _statements: Statements,
    _jumps: Statements,
    _updateBasicBlock?: BasicBlock | null,
  ): Statements {
    this.events.push(`sub:${basicBlock.getIndex()}:stack=${String(this.stack.size())}`);
    return this.subStatements.get(basicBlock) as Statements;
  }
}

test("StatementMaker sorts and groups switch cases while restoring the case-entry stack", () => {
  const maker = InspectableStatementMaker.create();
  const switchBlock = block(1, BasicBlock.TYPE_SWITCH);
  const sharedCase = block(2, BasicBlock.TYPE_END, 10, 11);
  const singleCase = block(3, BasicBlock.TYPE_END, 30, 31);
  const defaultCase = block(4, BasicBlock.TYPE_END, 40, 41);
  const next = block(5, BasicBlock.TYPE_END);
  switchBlock.setNext(next);
  switchBlock.setSwitchCases(
    new DefaultList(
      new BasicBlock.SwitchCase(3, singleCase),
      new BasicBlock.SwitchCase(defaultCase),
      new BasicBlock.SwitchCase(2, sharedCase),
      new BasicBlock.SwitchCase(1, sharedCase),
    ),
  );
  const preSortIterator = switchBlock.getSwitchCases().iterator();
  assert.equal(preSortIterator.next().getValue(), 3);

  const blocks = new DefaultList<SwitchStatementBlock | null>();
  const switchStatement = new SwitchStatement(integer(7), blocks);
  maker.setSwitchStatement(switchStatement);
  maker.push(integer(99));
  maker.setBuilder(sharedCase, (statements) => {
    statements.add(new CommentStatement("shared"));
    maker.push(integer(100));
  });
  maker.setBuilder(singleCase, (statements) => {
    statements.add(new CommentStatement("single"));
    maker.push(integer(101));
  });
  maker.setBuilder(defaultCase, (statements) => {
    statements.add(new CommentStatement("default"));
    maker.push(integer(102));
  });
  maker.setBuilder(next, (statements) => statements.add(new CommentStatement("next")));
  const statements = new Statements();

  maker.runSwitch(switchBlock, statements);

  assert.deepEqual(
    switchBlock.getSwitchCases().toArray().map((item) => [
      item.getOffset(),
      item.getValue(),
      item.isDefaultCase(),
    ]),
    [
      [10, 1, false],
      [10, 2, false],
      [30, 3, false],
      [40, 0, true],
    ],
  );
  assert.deepEqual(maker.events, [
    "bytecode:1",
    "build:2:stack=1",
    "build:3:stack=1",
    "build:4:stack=1",
    "build:5:stack=2",
  ]);
  assert.equal(maker.stackSize(), 2);
  assert.throws(
    () => preSortIterator.next(),
    (error: unknown) =>
      error instanceof Error && error.name === "ConcurrentModificationException",
  );
  assert.equal(statements.getFirst(), switchStatement);
  assert.equal(commentText(statements.getLast()), "next");
  assert.equal(blocks.size(), 3);

  const first = blocks.get(0);
  assert.ok(first instanceof SwitchStatement.MultiLabelsBlock);
  assert.deepEqual(
    first.getLabels().toArray().map((label) => label?.getExpression().getIntegerValue()),
    [1, 2],
  );
  assert.equal(commentText(first.getStatements().getFirst()), "shared");

  const second = blocks.get(1);
  assert.ok(second instanceof SwitchStatement.LabelBlock);
  assert.equal(second.getLabel().getExpression().getIntegerValue(), 3);
  assert.equal(commentText(second.getStatements().getFirst()), "single");

  const third = blocks.get(2);
  assert.ok(third instanceof SwitchStatement.LabelBlock);
  assert.equal(third.getLabel(), SwitchStatement.DEFAULT_LABEL);
  assert.equal(commentText(third.getStatements().getFirst()), "default");
});

test("StatementMaker preserves ordinary try flags and destructive finally cleanup", () => {
  const maker = InspectableStatementMaker.create();
  const tryBlock = block(10, BasicBlock.TYPE_TRY);
  const bodyBlock = block(11, BasicBlock.TYPE_END);
  const finallyBlock = block(12, BasicBlock.TYPE_END);
  const next = block(13, BasicBlock.TYPE_END);
  tryBlock.setSub1(bodyBlock);
  tryBlock.setNext(next);
  tryBlock.addExceptionHandler(null, finallyBlock);

  const synthetic = localVariable(1);
  const firstReference = reference(synthetic);
  const secondReference = reference(synthetic);
  const tryStatements = new Statements(new CommentStatement("try"));
  const finallyStatements = new Statements(
    new ExpressionStatement(
      assignment(
        firstReference,
        new NullExpression(ObjectType.TYPE_OBJECT),
      ),
    ),
    new CommentStatement("finally"),
    new (class extends CommentStatement {
      public constructor() {
        super("throw");
      }
      public override isThrowStatement(): boolean {
        return true;
      }
      public override getExpression(): Expression {
        return secondReference;
      }
    })(),
  );
  maker.setSubStatements(bodyBlock, tryStatements);
  maker.setSubStatements(finallyBlock, finallyStatements);
  maker.setBuilder(next, () => {});
  const removed: AbstractLocalVariable[] = [];
  maker.setLocalVariableMaker({
    removeLocalVariable(value: AbstractLocalVariable): void {
      removed.push(value);
    },
  } as unknown as LocalVariableMaker);
  const statements = new Statements();

  maker.runTry(tryBlock, statements, false, true);

  const result = statements.getFirst();
  assert.ok(result instanceof ClassFileTryStatement);
  assert.equal(result.getTryStatements(), tryStatements);
  assert.equal(result.getFinallyStatements(), finallyStatements);
  assert.equal(result.isJsr(), false);
  assert.equal(result.isEclipse(), true);
  assert.equal(finallyStatements.size(), 1);
  assert.equal(commentText(finallyStatements.getFirst()), "finally");
  assert.deepEqual(removed, [synthetic]);
  assert.equal(maker.removeFinallyFlag(), true);
  assert.deepEqual(maker.events, [
    "sub:11:stack=0",
    "sub:12:stack=1",
    "build:13:stack=1",
  ]);
});

test("StatementMaker constructs catch clauses in handler order and removes the synthetic exception assignment", () => {
  const code = new Uint8Array([58, 1]);
  const method = new Method(
    0,
    "m",
    "()V",
    new Map([["Code", new AttributeCode(1, 2, code, [], null)]]),
    null,
  );
  const graph = new ControlFlowGraph(method);
  graph.setOffsetToLineNumbers([77, 77]);
  const tryBlock = block(20, BasicBlock.TYPE_TRY, 0, 1, graph);
  const bodyBlock = block(21, BasicBlock.TYPE_END, 0, 1, graph);
  const handlerBlock = block(22, BasicBlock.TYPE_END, 0, 2, graph);
  const next = block(23, BasicBlock.TYPE_END, 0, 1, graph);
  tryBlock.setSub1(bodyBlock);
  tryBlock.setNext(next);
  tryBlock.addExceptionHandler("java/lang/RuntimeException", handlerBlock);
  tryBlock
    .getExceptionHandlers()
    .getFirst()
    .addInternalThrowableName("java/lang/IllegalStateException");

  const maker = InspectableStatementMaker.create();
  const exception = localVariable(1, ObjectType.TYPE_THROWABLE, "ex");
  const frameEvents: string[] = [];
  maker.setLocalVariableMaker({
    pushFrame(statements: Statements): void {
      frameEvents.push(`push:${statements.size()}`);
    },
    popFrame(): void {
      frameEvents.push("pop");
    },
    getExceptionLocalVariable(
      index: number,
      offset: number,
      type: ObjectType,
    ): AbstractLocalVariable {
      frameEvents.push(`exception:${index}:${offset}:${type.getInternalName()}`);
      return exception;
    },
  } as LocalVariableMaker);
  const typeCalls: string[] = [];
  maker.setTypeMaker({
    makeFromInternalTypeName(name: string): ObjectType {
      typeCalls.push(name);
      return new ObjectType(name, name.replaceAll("/", "."), name.slice(name.lastIndexOf("/") + 1));
    },
  } as TypeMaker);
  maker.setSubStatements(bodyBlock, new Statements(new CommentStatement("try")));
  maker.setBuilder(handlerBlock, (statements) => {
    const caught = maker.stackSize();
    assert.equal(caught, 1);
    statements.add(
      new ExpressionStatement(
        assignment(reference(exception, 77), new NullExpression(ObjectType.TYPE_THROWABLE)),
      ),
    );
    statements.add(new CommentStatement("catch"));
  });
  maker.setBuilder(next, () => {});
  const statements = new Statements();

  maker.runTry(tryBlock, statements, false, false);

  const result = statements.getFirst();
  assert.ok(result instanceof ClassFileTryStatement);
  const catches = result.getCatchClauses();
  assert.equal(catches.size(), 1);
  const catchClause = catches.getFirst();
  assert.ok(catchClause instanceof ClassFileTryStatementCatchClause);
  assert.equal(catchClause.getLineNumber(), 77);
  assert.equal(catchClause.getLocalVariable(), exception);
  assert.equal(catchClause.getStatements().size(), 1);
  assert.equal(commentText(catchClause.getStatements().getFirst()), "catch");
  assert.equal(catchClause.getOtherTypes().getFirst().getInternalName(), "java/lang/IllegalStateException");
  assert.deepEqual(frameEvents, [
    "push:0",
    "exception:1:2:java/lang/RuntimeException",
    "pop",
  ]);
  assert.deepEqual(typeCalls, [
    "java/lang/RuntimeException",
    "java/lang/RuntimeException",
    "java/lang/IllegalStateException",
  ]);
});

test("StatementMaker selects synchronized and try-with-resources forms", () => {
  const monitorLocal = localVariable(2);
  const monitor = new LocalVariableReferenceExpression(
    30,
    ObjectType.TYPE_OBJECT,
    "monitor",
  );
  const monitorReference = reference(monitorLocal, 30);
  const syncMaker = InspectableStatementMaker.create();
  const syncBlock = block(30, BasicBlock.TYPE_TRY);
  const syncBodyBlock = block(31, BasicBlock.TYPE_END);
  const syncFinallyBlock = block(32, BasicBlock.TYPE_END);
  syncBlock.setSub1(syncBodyBlock);
  syncBlock.setNext(BasicBlock.END);
  syncBlock.addExceptionHandler(null, syncFinallyBlock);
  const syncBody = new Statements(
    new CommentStatement("body"),
    new ClassFileMonitorExitStatement(monitorReference),
  );
  syncMaker.setSubStatements(syncBodyBlock, syncBody);
  syncMaker.setSubStatements(
    syncFinallyBlock,
    new Statements(
      new ClassFileMonitorExitStatement(monitorReference),
      new CommentStatement("synthetic throw tail"),
    ),
  );
  syncMaker.setBuilder(BasicBlock.END, () => {});
  const removed: AbstractLocalVariable[] = [];
  syncMaker.setLocalVariableMaker({
    removeLocalVariable(value: AbstractLocalVariable): void {
      removed.push(value);
    },
  } as unknown as LocalVariableMaker);
  const syncStatements = new Statements(
    new ExpressionStatement(assignment(monitorReference, monitor)),
    new ClassFileMonitorEnterStatement(monitorReference),
  );

  syncMaker.runTry(syncBlock, syncStatements, false, false);

  assert.equal(syncStatements.size(), 1);
  const synchronized = syncStatements.getFirst();
  assert.ok(synchronized instanceof SynchronizedStatement);
  assert.equal(synchronized.getMonitor(), monitor);
  assert.equal(synchronized.getStatements(), syncBody);
  assert.equal(syncBody.size(), 1);
  assert.deepEqual(removed, [monitorLocal]);

  const resourceType = new ObjectType(
    "java/io/FileInputStream",
    "java.io.FileInputStream",
    "FileInputStream",
  );
  const resource = localVariable(3, resourceType, "input");
  const throwable = localVariable(4, ObjectType.TYPE_THROWABLE, "throwable");
  const finallyException = localVariable(
    6,
    ObjectType.TYPE_THROWABLE,
    "finallyException",
  );
  const initializer = new LocalVariableReferenceExpression(40, resourceType, "initializer");
  const resourceMethod = new Method(
    0,
    "resource",
    "()V",
    new Map([
      ["Code", new AttributeCode(1, 1, new Uint8Array([75]), [], null)],
    ]),
    null,
  );
  const resourceGraph = new ControlFlowGraph(resourceMethod);
  resourceGraph.setOffsetToLineNumbers([40]);
  const resourceMaker = InspectableStatementMaker.create();
  resourceMaker.setMajorVersion(51);
  const resourceBlock = block(40, BasicBlock.TYPE_TRY, 0, 1, resourceGraph);
  const resourceBodyBlock = block(41, BasicBlock.TYPE_END, 0, 1, resourceGraph);
  const resourceCatchBlock = block(42, BasicBlock.TYPE_END, 0, 1, resourceGraph);
  const resourceFinallyBlock = block(43, BasicBlock.TYPE_END, 0, 1, resourceGraph);
  resourceBlock.setSub1(resourceBodyBlock);
  resourceBlock.setNext(BasicBlock.END);
  resourceBlock.addExceptionHandler("java/lang/Throwable", resourceCatchBlock);
  resourceBlock.addExceptionHandler(null, resourceFinallyBlock);
  const resourceTryStatements = new Statements(ReturnStatement.RETURN);
  const closeResource = new MethodInvocationExpression(
    40,
    PrimitiveType.TYPE_VOID,
    NoExpression.NO_EXPRESSION,
    "example/Test",
    "$closeResource",
    "(Ljava/lang/Throwable;Ljava/lang/AutoCloseable;)V",
    new Expressions(reference(throwable, 40), reference(resource, 40)),
  );
  resourceMaker.setSubStatements(resourceBodyBlock, resourceTryStatements);
  resourceMaker.setSubStatements(
    resourceFinallyBlock,
    new Statements(
      new ExpressionStatement(
        assignment(
          reference(finallyException, 40),
          new NullExpression(ObjectType.TYPE_THROWABLE),
          ObjectType.TYPE_THROWABLE,
        ),
      ),
      new ExpressionStatement(closeResource),
      new ThrowStatement(reference(finallyException, 40)),
    ),
  );
  resourceMaker.setBuilder(resourceCatchBlock, () => {});
  resourceMaker.setBuilder(BasicBlock.END, () => {});
  const resourceRemoved: AbstractLocalVariable[] = [];
  const caught = localVariable(5, ObjectType.TYPE_THROWABLE, "caught");
  resourceMaker.setLocalVariableMaker({
    pushFrame(): void {},
    popFrame(): void {},
    getExceptionLocalVariable(): AbstractLocalVariable {
      return caught;
    },
    removeLocalVariable(value: AbstractLocalVariable): void {
      resourceRemoved.push(value);
    },
  } as unknown as LocalVariableMaker);
  const resourceStatements = new Statements(
    new ExpressionStatement(
      assignment(reference(resource, 40), initializer, resourceType),
    ),
    new ExpressionStatement(
      assignment(
        reference(throwable, 40),
        new NullExpression(ObjectType.TYPE_THROWABLE),
        ObjectType.TYPE_THROWABLE,
      ),
    ),
  );

  resourceMaker.runTry(resourceBlock, resourceStatements, false, false);

  assert.equal(resourceMaker.mergeResourcesFlag(), true);
  assert.equal(resourceStatements.size(), 1);
  const resourceResult = resourceStatements.getFirst();
  assert.ok(resourceResult instanceof ClassFileTryStatement);
  assert.equal(resourceResult.getResources().size(), 1);
  assert.equal(resourceResult.getResources().getFirst().getExpression(), initializer);
  assert.deepEqual(resourceRemoved, [finallyException, throwable]);
});

test("StatementMaker removes synthetic JSR storage after branch and next traversal", () => {
  const maker = InspectableStatementMaker.create();
  const jsr = block(50, BasicBlock.TYPE_JSR);
  const branch = block(51, BasicBlock.TYPE_END);
  const next = block(52, BasicBlock.TYPE_END);
  jsr.setBranch(branch);
  jsr.setNext(next);
  const synthetic = localVariable(5);
  maker.setBuilder(jsr, () => {});
  maker.setBuilder(branch, (statements) => statements.add(new CommentStatement("branch")));
  maker.setBuilder(next, (statements) => statements.add(new CommentStatement("next")));
  const removed: AbstractLocalVariable[] = [];
  maker.setLocalVariableMaker({
    removeLocalVariable(value: AbstractLocalVariable): void {
      removed.push(value);
    },
  } as LocalVariableMaker);
  const statements = new Statements(new CommentStatement("before"));
  maker.setSwitchStatement(null as never);
  const originalParse = maker["parseByteCode"].bind(maker);
  Object.defineProperty(maker, "parseByteCode", {
    value(basicBlock: BasicBlock, target: Statements): void {
      originalParse(basicBlock, target);
      target.add(
        new ExpressionStatement(
          assignment(reference(synthetic), integer(1)),
        ),
      );
    },
  });

  maker.runJSR(jsr, statements);

  assert.deepEqual(
    statements.toArray().map((statement) => commentText(statement)),
    ["before", "branch", "next"],
  );
  assert.deepEqual(removed, [synthetic]);
  assert.deepEqual(maker.events, [
    "bytecode:50",
    "build:51:stack=0",
    "build:52:stack=0",
  ]);
});

test("StatementMaker removes only the source-recognized exception-reference prefixes", () => {
  const maker = InspectableStatementMaker.create();
  const local = localVariable(6);
  const binary = new Statements(
    new ExpressionStatement(
      assignment(reference(local), new NullExpression(ObjectType.TYPE_OBJECT)),
    ),
    new CommentStatement("body"),
  );
  maker.removeException(binary);
  assert.equal(binary.size(), 1);

  const directNull = new Statements(
    new ExpressionStatement(new NullExpression(ObjectType.TYPE_OBJECT)),
    new CommentStatement("body"),
  );
  maker.removeException(directNull);
  assert.equal(directNull.size(), 1);

  const retained = new Statements(
    new ExpressionStatement(
      assignment(reference(local), integer(1)),
    ),
  );
  maker.removeException(retained);
  assert.equal(retained.size(), 1);
});
