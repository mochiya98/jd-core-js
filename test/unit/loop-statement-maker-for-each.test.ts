import assert from "node:assert/strict";
import test from "node:test";

import { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LengthExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LengthExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileNewExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileForEachStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileForEachStatement.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { LoopStatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LoopStatementMaker.ts";
import type { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

const ITERATOR_TYPE = new ObjectType(
  "java/util/Iterator",
  "java.util.Iterator",
  "Iterator",
);

class InspectableLoopStatementMaker extends LoopStatementMaker {
  public static runMakeConditionLoop(
    majorVersion: number,
    typeBounds: Map<string, BaseType>,
    localVariableMaker: LocalVariableMaker,
    loopBasicBlock: BasicBlock,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements,
  ): Statement {
    return this.makeConditionLoop(
      majorVersion,
      typeBounds,
      localVariableMaker,
      loopBasicBlock,
      statements,
      condition,
      subStatements,
    );
  }

  public static runMakeForEachArray(
    typeBounds: Map<string, BaseType>,
    localVariableMaker: LocalVariableMaker,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements,
  ): Statement | null {
    return this.makeForEachArray(
      typeBounds,
      localVariableMaker,
      statements,
      condition,
      subStatements,
    );
  }

  public static runMakeForEachList(
    typeBounds: Map<string, BaseType>,
    localVariableMaker: LocalVariableMaker,
    statements: Statements,
    condition: Expression | null,
    subStatements: Statements,
  ): Statement | null {
    return this.makeForEachList(
      typeBounds,
      localVariableMaker,
      statements,
      condition,
      subStatements,
    );
  }
}

function reference(
  lineNumber: number,
  offset: number,
  localVariable: AbstractLocalVariable,
): ClassFileLocalVariableReferenceExpression {
  return new ClassFileLocalVariableReferenceExpression(
    lineNumber,
    offset,
    localVariable,
  );
}

function assignment(
  lineNumber: number,
  left: Expression,
  right: Expression,
): BinaryOperatorExpression {
  return new BinaryOperatorExpression(
    lineNumber,
    left.getType(),
    left,
    "=",
    right,
    16,
  );
}

function loopBlock(): BasicBlock {
  return new BasicBlock(null, 7, BasicBlock.TYPE_LOOP, 10, 40, false);
}

function recordingMaker(
  removed: AbstractLocalVariable[],
): LocalVariableMaker {
  return {
    changeFrame(_localVariable: AbstractLocalVariable): void {},
    removeLocalVariable(localVariable: AbstractLocalVariable): void {
      removed.push(localVariable);
    },
  } as unknown as LocalVariableMaker;
}

function objectVariable(
  index: number,
  offset: number,
  type: Type,
  name: string | null,
): ObjectLocalVariable {
  return new ObjectLocalVariable(
    null as unknown as TypeMaker,
    index,
    offset,
    type,
    name,
  );
}

interface ArrayScenario {
  readonly array: Expression;
  readonly outer: Statements;
  readonly condition: Expression;
  readonly body: Statements;
  readonly syntheticArray: GenericLocalVariable;
  readonly syntheticLength: PrimitiveLocalVariable;
  readonly syntheticIndex: PrimitiveLocalVariable;
  readonly item: GenericLocalVariable;
  readonly unrelatedUpdateVariable: PrimitiveLocalVariable;
}

function createArrayScenario(
  syntheticArrayName: string | null = "arr$",
  syntheticIndexName: string | null = "i$",
  useUnrelatedUpdate = false,
): ArrayScenario {
  const arrayType = new GenericType("T", 1);
  const sourceArray = new GenericLocalVariable(1, 0, arrayType, "array");
  const syntheticArray = new GenericLocalVariable(
    2,
    1,
    arrayType,
    syntheticArrayName,
  );
  const syntheticLength = new PrimitiveLocalVariable(
    3,
    1,
    PrimitiveType.TYPE_INT,
    "len$",
  );
  const syntheticIndex = new PrimitiveLocalVariable(
    4,
    1,
    PrimitiveType.TYPE_INT,
    syntheticIndexName,
  );
  const unrelatedUpdateVariable = new PrimitiveLocalVariable(
    6,
    1,
    PrimitiveType.TYPE_INT,
    "other",
  );
  const item = new GenericLocalVariable(5, 1, new GenericType("U"), "item");
  const lineNumber = 12;
  const array = reference(lineNumber, 1, sourceArray);
  const outer = new Statements(
    new ExpressionStatement(
      assignment(10, reference(10, 2, syntheticArray), array),
    ),
    new ExpressionStatement(
      assignment(
        lineNumber,
        reference(lineNumber, 3, syntheticLength),
        new LengthExpression(
          lineNumber,
          reference(lineNumber, 4, syntheticArray),
        ),
      ),
    ),
    new ExpressionStatement(
      assignment(
        lineNumber,
        reference(lineNumber, 5, syntheticIndex),
        new IntegerConstantExpression(
          lineNumber,
          PrimitiveType.TYPE_INT,
          0,
        ),
      ),
    ),
  );
  const condition = new BinaryOperatorExpression(
    lineNumber,
    PrimitiveType.TYPE_BOOLEAN,
    reference(lineNumber, 6, syntheticIndex),
    "<",
    reference(lineNumber, 7, syntheticLength),
    7,
  );
  const updateVariable = useUnrelatedUpdate
    ? unrelatedUpdateVariable
    : syntheticIndex;
  const body = new Statements(
    new ExpressionStatement(
      assignment(
        lineNumber,
        reference(lineNumber, 8, item),
        new ArrayExpression(
          lineNumber,
          reference(lineNumber, 9, syntheticArray),
          reference(lineNumber, 10, syntheticIndex),
        ),
      ),
    ),
    new ExpressionStatement(
      new PostOperatorExpression(
        lineNumber,
        reference(lineNumber, 11, updateVariable),
        "--",
      ),
    ),
  );

  return {
    array,
    outer,
    condition,
    body,
    syntheticArray,
    syntheticLength,
    syntheticIndex,
    item,
    unrelatedUpdateVariable,
  };
}

interface IteratorScenario {
  readonly list: Expression;
  readonly outer: Statements;
  readonly condition: MethodInvocationExpression;
  readonly body: Statements;
  readonly syntheticIterator: ObjectLocalVariable;
  readonly item: ObjectLocalVariable;
}

function createIteratorScenario(
  list: Expression,
  itemType: Type,
  wrapListInCast = false,
  useIteratorLater = false,
): IteratorScenario {
  const lineNumber = 20;
  const syntheticIterator = objectVariable(
    10,
    1,
    ITERATOR_TYPE,
    "iterator$",
  );
  const item = objectVariable(11, 1, itemType, "item");
  const iteratorReceiver = wrapListInCast
    ? new CastExpression(list.getType(), list)
    : list;
  const iteratorCall = new MethodInvocationExpression(
    lineNumber,
    ITERATOR_TYPE,
    iteratorReceiver,
    "java/lang/Iterable",
    "iterator",
    "()Ljava/util/Iterator;",
  );
  const outer = new Statements(
    new ExpressionStatement(
      assignment(
        lineNumber,
        reference(lineNumber, 30, syntheticIterator),
        iteratorCall,
      ),
    ),
  );
  const condition = new MethodInvocationExpression(
    lineNumber,
    PrimitiveType.TYPE_BOOLEAN,
    reference(lineNumber, 31, syntheticIterator),
    "java/util/Iterator",
    "hasNext",
    "()Z",
  );
  const next = new MethodInvocationExpression(
    lineNumber,
    ObjectType.TYPE_OBJECT,
    reference(lineNumber, 32, syntheticIterator),
    "java/util/Iterator",
    "next",
    "()Ljava/lang/Object;",
  );
  const body = new Statements(
    new ExpressionStatement(
      assignment(
        lineNumber,
        reference(lineNumber, 33, item),
        new CastExpression(itemType, next),
      ),
    ),
  );

  if (useIteratorLater) {
    body.add(
      new ExpressionStatement(
        reference(lineNumber + 1, 34, syntheticIterator),
      ),
    );
  }

  return { list, outer, condition, body, syntheticIterator, item };
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("Java 5 array loops collapse after full shape recognition", () => {
  const scenario = createArrayScenario();
  const removed: AbstractLocalVariable[] = [];

  const result = InspectableLoopStatementMaker.runMakeConditionLoop(
    49,
    new Map(),
    recordingMaker(removed),
    loopBlock(),
    scenario.outer,
    scenario.condition,
    scenario.body,
  );

  assert.ok(result instanceof ClassFileForEachStatement);
  assert.equal(result.getExpression(), scenario.array);
  assert.equal(result.getStatements(), scenario.body);
  assert.equal(scenario.item.isDeclared(), true);
  assert.equal(scenario.item.getType().getName(), "T");
  assert.equal(scenario.item.getType().getDimension(), 0);
  assert.equal(scenario.outer.isEmpty(), true);
  assert.equal(scenario.body.isEmpty(), true);
  assert.deepEqual(removed, [
    scenario.syntheticArray,
    scenario.syntheticIndex,
    scenario.syntheticLength,
  ]);
});

test("array recognition preserves the source omission of update variable and operator checks", () => {
  const scenario = createArrayScenario("arr$", "i$", true);

  const result = InspectableLoopStatementMaker.runMakeForEachArray(
    new Map(),
    recordingMaker([]),
    scenario.outer,
    scenario.condition,
    scenario.body,
  );

  assert.ok(result instanceof ClassFileForEachStatement);
  assert.equal(scenario.unrelatedUpdateVariable.getReferences().size(), 1);
});

test("array rejection and pre-Java-5 gating do not remove synthetic locals", () => {
  const rejected = createArrayScenario("array", "i$");
  const rejectedRemoved: AbstractLocalVariable[] = [];
  const rejectedOuter = rejected.outer.toArray();
  const rejectedBody = rejected.body.toArray();

  assert.equal(
    InspectableLoopStatementMaker.runMakeForEachArray(
      new Map(),
      recordingMaker(rejectedRemoved),
      rejected.outer,
      rejected.condition,
      rejected.body,
    ),
    null,
  );
  assert.deepEqual(rejected.outer.toArray(), rejectedOuter);
  assert.deepEqual(rejected.body.toArray(), rejectedBody);
  assert.equal(rejected.item.isDeclared(), false);
  assert.deepEqual(rejectedRemoved, []);

  const gated = createArrayScenario();
  const gatedRemoved: AbstractLocalVariable[] = [];
  const gatedResult = InspectableLoopStatementMaker.runMakeConditionLoop(
    48,
    new Map(),
    recordingMaker(gatedRemoved),
    loopBlock(),
    gated.outer,
    gated.condition,
    gated.body,
  );

  assert.equal(gatedResult instanceof ClassFileForEachStatement, false);
  assert.deepEqual(gatedRemoved, []);
  assert.equal(gated.item.isDeclared(), false);
});

test("parameterized iterator loops strip casts and project the element type", () => {
  const listType = new ObjectType(
    "java/util/List",
    "java.util.List",
    "List",
    ObjectType.TYPE_STRING,
  );
  const listVariable = objectVariable(20, 0, listType, "list");
  const list = reference(20, 40, listVariable);
  const scenario = createIteratorScenario(
    list,
    ObjectType.TYPE_OBJECT,
    true,
  );
  const removed: AbstractLocalVariable[] = [];

  const result = InspectableLoopStatementMaker.runMakeForEachList(
    new Map(),
    recordingMaker(removed),
    scenario.outer,
    scenario.condition,
    scenario.body,
  );

  assert.ok(result instanceof ClassFileForEachStatement);
  assert.equal(result.getExpression(), list);
  assert.equal(result.getStatements(), scenario.body);
  assert.equal(scenario.item.getType(), ObjectType.TYPE_STRING);
  assert.equal(scenario.item.isDeclared(), true);
  assert.equal(scenario.outer.isEmpty(), true);
  assert.equal(scenario.body.isEmpty(), true);
  assert.deepEqual(removed, [scenario.syntheticIterator]);
});

test("raw iterator sources gain only the Java-selected cast or diamond", () => {
  const rawListType = new ObjectType(
    "java/util/List",
    "java.util.List",
    "List",
  );
  const rawVariable = objectVariable(20, 0, rawListType, "list");
  const rawList = reference(20, 40, rawVariable);
  const castScenario = createIteratorScenario(
    rawList,
    ObjectType.TYPE_STRING,
  );

  const castResult = InspectableLoopStatementMaker.runMakeForEachList(
    new Map(),
    recordingMaker([]),
    castScenario.outer,
    castScenario.condition,
    castScenario.body,
  ) as ClassFileForEachStatement;
  const cast = castResult.getExpression();

  assert.ok(cast instanceof CastExpression);
  assert.equal(cast.getExpression(), rawList);
  const iterableType = cast.getType() as ObjectType;
  assert.equal(iterableType.getInternalName(), "java/lang/Iterable");
  assert.equal(iterableType.getTypeArguments(), ObjectType.TYPE_STRING);

  const allocation = new ClassFileNewExpression(20, rawListType);
  const diamondScenario = createIteratorScenario(
    allocation,
    ObjectType.TYPE_STRING,
  );
  const diamondResult = InspectableLoopStatementMaker.runMakeForEachList(
    new Map(),
    recordingMaker([]),
    diamondScenario.outer,
    diamondScenario.condition,
    diamondScenario.body,
  ) as ClassFileForEachStatement;

  assert.equal(diamondResult.getExpression(), allocation);
  assert.equal(
    allocation.getType().getTypeArguments(),
    DiamondTypeArgument.DIAMOND,
  );
});

test("later iterator use rejects the pattern without partial mutation", () => {
  const listType = new ObjectType(
    "java/util/List",
    "java.util.List",
    "List",
    ObjectType.TYPE_STRING,
  );
  const list = reference(
    20,
    40,
    objectVariable(20, 0, listType, "list"),
  );
  const scenario = createIteratorScenario(
    list,
    ObjectType.TYPE_OBJECT,
    false,
    true,
  );
  const outer = scenario.outer.toArray();
  const body = scenario.body.toArray();
  const removed: AbstractLocalVariable[] = [];

  const result = InspectableLoopStatementMaker.runMakeForEachList(
    new Map(),
    recordingMaker(removed),
    scenario.outer,
    scenario.condition,
    scenario.body,
  );

  assert.equal(result, null);
  assert.deepEqual(scenario.outer.toArray(), outer);
  assert.deepEqual(scenario.body.toArray(), body);
  assert.equal(scenario.item.isDeclared(), false);
  assert.deepEqual(removed, []);
});

test("null conditions reject before list dereference", () => {
  assert.equal(
    InspectableLoopStatementMaker.runMakeForEachArray(
      new Map(),
      null as unknown as LocalVariableMaker,
      null as unknown as Statements,
      null,
      null as unknown as Statements,
    ),
    null,
  );
  assert.equal(
    InspectableLoopStatementMaker.runMakeForEachList(
      new Map(),
      null as unknown as LocalVariableMaker,
      null as unknown as Statements,
      null,
      null as unknown as Statements,
    ),
    null,
  );
});

test("a non-ClassFile new expression fails after Java-ordered accepted-pattern mutation", () => {
  const rawListType = new ObjectType(
    "java/util/List",
    "java.util.List",
    "List",
  );
  const ordinaryNew = new NewExpression(20, rawListType, "()V");
  const scenario = createIteratorScenario(
    ordinaryNew,
    ObjectType.TYPE_STRING,
  );
  const removed: AbstractLocalVariable[] = [];

  assert.equal(
    errorName(() =>
      InspectableLoopStatementMaker.runMakeForEachList(
        new Map(),
        recordingMaker(removed),
        scenario.outer,
        scenario.condition,
        scenario.body,
      ),
    ),
    "ClassCastException",
  );
  assert.equal(scenario.outer.isEmpty(), true);
  assert.equal(scenario.body.isEmpty(), true);
  assert.equal(scenario.item.isDeclared(), true);
  assert.deepEqual(removed, [scenario.syntheticIterator]);
});
