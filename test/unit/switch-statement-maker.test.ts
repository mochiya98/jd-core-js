import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { EnumConstantReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { IfStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import {
  SwitchStatement,
  SwitchStatementExpressionLabel,
  SwitchStatementLabelBlock,
  SwitchStatementMultiLabelsBlock,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { TryStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { SwitchStatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/SwitchStatementMaker.ts";
import type { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

function errorName(action: () => void): string {
  try {
    action();
    return "none";
  } catch (error) {
    return error instanceof Error ? error.name : "unknown";
  }
}

function reference(
  lineNumber: number,
  localVariable: AbstractLocalVariable,
): ClassFileLocalVariableReferenceExpression {
  return new ClassFileLocalVariableReferenceExpression(
    lineNumber,
    0,
    localVariable,
  );
}

function assignment(
  lineNumber: number,
  type: Type,
  left: Expression,
  right: Expression,
): BinaryOperatorExpression {
  return new BinaryOperatorExpression(
    lineNumber,
    type,
    left,
    "=",
    right,
    16,
  );
}

interface StringScenario {
  readonly currentSwitch: SwitchStatement;
  readonly labels: readonly SwitchStatementExpressionLabel[];
  readonly originalCondition: Expression;
  readonly ordinalIndex: PrimitiveLocalVariable;
  readonly previousSwitch: SwitchStatement;
  readonly statements: Statements;
  readonly stringIndex: ObjectLocalVariable;
}

function stringScenario(currentLineNumber = 10): StringScenario {
  const stringIndex = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    1,
    0,
    ObjectType.TYPE_STRING,
    "s1",
  );
  const ordinalIndex = new PrimitiveLocalVariable(
    2,
    0,
    PrimitiveType.TYPE_INT,
    "s2",
  );
  const originalCondition = new LocalVariableReferenceExpression(
    10,
    ObjectType.TYPE_STRING,
    "value",
  );
  const setupString = new ExpressionStatement(
    assignment(
      10,
      ObjectType.TYPE_STRING,
      reference(10, stringIndex),
      originalCondition,
    ),
  );
  const setupOrdinal = new ExpressionStatement(
    assignment(
      10,
      PrimitiveType.TYPE_INT,
      reference(10, ordinalIndex),
      new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, -1),
    ),
  );
  const hashCondition = new MethodInvocationExpression(
    10,
    PrimitiveType.TYPE_INT,
    reference(10, stringIndex),
    "java/lang/String",
    "hashCode",
    "()I",
  );
  const ifStatements = new Statements();

  for (const [index, value] of [[0, "One"], [1, "Two"]] as const) {
    const equalsCondition = new MethodInvocationExpression(
      10,
      PrimitiveType.TYPE_BOOLEAN,
      reference(10, stringIndex),
      "java/lang/String",
      "equals",
      "(Ljava/lang/Object;)Z",
      new StringConstantExpression(10, value),
    );
    const mappedAssignment = new ExpressionStatement(
      assignment(
        10,
        PrimitiveType.TYPE_INT,
        reference(10, ordinalIndex),
        new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, index),
      ),
    );
    ifStatements.add(
      new IfStatement(equalsCondition, new Statements(mappedAssignment)),
    );
  }

  ifStatements.add(BreakStatement.BREAK);
  const previousSwitch = new SwitchStatement(
    hashCondition,
    new DefaultList([
      new SwitchStatementLabelBlock(
        new SwitchStatementExpressionLabel(
          new IntegerConstantExpression(PrimitiveType.TYPE_INT, 123),
        ),
        ifStatements,
      ),
    ]),
  );
  const labels = [0, 1, 7].map(
    (value, index) =>
      new SwitchStatementExpressionLabel(
        new IntegerConstantExpression(20 + index, PrimitiveType.TYPE_INT, value),
      ),
  );
  const currentSwitch = new SwitchStatement(
    reference(currentLineNumber, ordinalIndex),
    new DefaultList([
      new SwitchStatementLabelBlock(labels[0]!, new Statements()),
      new SwitchStatementMultiLabelsBlock(
        new DefaultList([
          labels[1]!,
          SwitchStatement.DEFAULT_LABEL,
          labels[2]!,
        ]),
        new Statements(),
      ),
      new SwitchStatementLabelBlock(
        SwitchStatement.DEFAULT_LABEL,
        new Statements(),
      ),
    ]),
  );
  const statements = new Statements(
    ReturnStatement.RETURN,
    setupString,
    setupOrdinal,
    previousSwitch,
    currentSwitch,
  );

  return {
    currentSwitch,
    labels,
    originalCondition,
    ordinalIndex,
    previousSwitch,
    statements,
    stringIndex,
  };
}

function recordingMaker(
  removed: AbstractLocalVariable[],
): LocalVariableMaker {
  return {
    removeLocalVariable(localVariable: AbstractLocalVariable): void {
      removed.push(localVariable);
    },
  } as unknown as LocalVariableMaker;
}

function classFile(name: string): ClassFile {
  return new ClassFile(52, 0, 0, name, "java/lang/Object", [], [], [], null);
}

function body(name: string): ClassFileBodyDeclaration {
  return new ClassFileBodyDeclaration(classFile(name), null, null, null);
}

function methodDeclaration(
  owner: ClassFileBodyDeclaration,
  name: string,
  statements: Statements,
): ClassFileMethodDeclaration {
  const method = new Method(0, name, "()V", null, null);
  const declaration = new ClassFileMethodDeclaration(
    owner,
    owner.getClassFile(),
    method,
    name,
    PrimitiveType.TYPE_VOID,
    null,
    null,
    null,
  );
  declaration.setStatements(statements);
  return declaration;
}

interface EnumSwitchScenario {
  readonly enumExpression: LocalVariableReferenceExpression;
  readonly enumType: ObjectType;
  readonly labels: readonly SwitchStatementExpressionLabel[];
  readonly mapExpression: Expression;
  readonly switchStatement: SwitchStatement;
}

function enumSwitchScenario(mapExpression: Expression): EnumSwitchScenario {
  const enumType = new ObjectType(
    "example/TestEnum",
    "example.TestEnum",
    "TestEnum",
  );
  const enumExpression = new LocalVariableReferenceExpression(
    30,
    enumType,
    "value",
  );
  const ordinal = new MethodInvocationExpression(
    30,
    PrimitiveType.TYPE_INT,
    enumExpression,
    enumType.getInternalName(),
    "ordinal",
    "()I",
  );
  const labels = [1, 2, 9].map(
    (value, index) =>
      new SwitchStatementExpressionLabel(
        new IntegerConstantExpression(40 + index, PrimitiveType.TYPE_INT, value),
      ),
  );
  const switchStatement = new SwitchStatement(
    new ArrayExpression(30, mapExpression, ordinal),
    new DefaultList([
      new SwitchStatementLabelBlock(labels[0]!, new Statements()),
      new SwitchStatementMultiLabelsBlock(
        new DefaultList([
          labels[1]!,
          SwitchStatement.DEFAULT_LABEL,
          labels[2]!,
        ]),
        new Statements(),
      ),
      new SwitchStatementLabelBlock(
        SwitchStatement.DEFAULT_LABEL,
        new Statements(),
      ),
    ]),
  );

  return { enumExpression, enumType, labels, mapExpression, switchStatement };
}

function enumMappingTry(
  mapExpression: Expression,
  enumType: ObjectType,
  name: string,
  index: number,
): TryStatement {
  const enumConstant = new FieldReferenceExpression(
    enumType,
    NoExpression.NO_EXPRESSION,
    enumType.getInternalName(),
    name,
    `L${enumType.getInternalName()};`,
  );
  const ordinal = new MethodInvocationExpression(
    PrimitiveType.TYPE_INT,
    enumConstant,
    enumType.getInternalName(),
    "ordinal",
    "()I",
  );
  const left = new ArrayExpression(mapExpression, ordinal);
  const expression = assignment(
    0,
    PrimitiveType.TYPE_INT,
    left,
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, index),
  );
  return new TryStatement(
    new Statements(new ExpressionStatement(expression)),
    null,
    null,
  );
}

function labelExpression(
  label: SwitchStatementExpressionLabel,
): Expression {
  return label.getExpression();
}

test("makeSwitchString rewrites single and multi labels, preserves defaults, and removes synthetic setup", () => {
  const scenario = stringScenario();
  const removed: AbstractLocalVariable[] = [];

  SwitchStatementMaker.makeSwitchString(
    recordingMaker(removed),
    scenario.statements,
    scenario.currentSwitch,
  );

  assert.equal(scenario.statements.size(), 2);
  assert.equal(scenario.statements.getFirst(), ReturnStatement.RETURN);
  assert.equal(scenario.statements.getLast(), scenario.currentSwitch);
  assert.equal(scenario.currentSwitch.getCondition(), scenario.originalCondition);
  assert.deepEqual(removed, [scenario.stringIndex, scenario.ordinalIndex]);

  const first = labelExpression(scenario.labels[0]!);
  const second = labelExpression(scenario.labels[1]!);
  const missing = labelExpression(scenario.labels[2]!);
  assert.ok(first instanceof StringConstantExpression);
  assert.ok(second instanceof StringConstantExpression);
  assert.ok(missing instanceof StringConstantExpression);
  assert.equal(first.getStringValue(), "One");
  assert.equal(second.getStringValue(), "Two");
  assert.equal(missing.getStringValue() as unknown, null);
  assert.equal(first.getLineNumber(), 20);
  assert.equal(second.getLineNumber(), 21);
  assert.equal(missing.getLineNumber(), 22);

  const blocks = scenario.currentSwitch.getBlocks();
  assert.equal(
    (blocks.get(1) as SwitchStatementMultiLabelsBlock).getLabels().get(1),
    SwitchStatement.DEFAULT_LABEL,
  );
  assert.equal(
    (blocks.get(2) as SwitchStatementLabelBlock).getLabel(),
    SwitchStatement.DEFAULT_LABEL,
  );
});

test("makeSwitchString leaves a failed line-number gate untouched", () => {
  const scenario = stringScenario(11);
  const removed: AbstractLocalVariable[] = [];
  const originalLabels = scenario.labels.map((label) => label.getExpression());

  SwitchStatementMaker.makeSwitchString(
    recordingMaker(removed),
    scenario.statements,
    scenario.currentSwitch,
  );

  assert.equal(scenario.statements.size(), 5);
  assert.equal(scenario.currentSwitch.getCondition().getLineNumber(), 11);
  assert.deepEqual(removed, []);
  assert.deepEqual(
    scenario.labels.map((label) => label.getExpression()),
    originalLabels,
  );
});

test("makeSwitchString preserves mutation timing for null makers and invalid previous statements", () => {
  const nullMaker = stringScenario();
  assert.equal(
    errorName(() =>
      SwitchStatementMaker.makeSwitchString(
        null,
        nullMaker.statements,
        nullMaker.currentSwitch,
      ),
    ),
    "NullPointerException",
  );
  assert.equal(nullMaker.statements.size(), 2);
  assert.equal(nullMaker.currentSwitch.getCondition(), nullMaker.originalCondition);

  const badPrevious = stringScenario();
  badPrevious.statements.set(3, BreakStatement.BREAK);
  assert.equal(
    errorName(() =>
      SwitchStatementMaker.makeSwitchString(
        recordingMaker([]),
        badPrevious.statements,
        badPrevious.currentSwitch,
      ),
    ),
    "ClassCastException",
  );
  assert.equal(badPrevious.statements.size(), 5);
});

test("makeSwitchString preserves null receiver failure for synthetic-local equality gates", () => {
  const nullFirst = stringScenario();
  const nullFirstReference = reference(10, nullFirst.stringIndex);
  nullFirstReference.setLocalVariable(null as unknown as AbstractLocalVariable);
  (nullFirst.previousSwitch.getCondition() as MethodInvocationExpression).setExpression(
    nullFirstReference,
  );
  assert.equal(
    errorName(() =>
      SwitchStatementMaker.makeSwitchString(
        recordingMaker([]),
        nullFirst.statements,
        nullFirst.currentSwitch,
      ),
    ),
    "NullPointerException",
  );
  assert.equal(nullFirst.statements.size(), 5);

  const nullSecond = stringScenario();
  const nullSecondReference = reference(10, nullSecond.ordinalIndex);
  nullSecondReference.setLocalVariable(null as unknown as AbstractLocalVariable);
  nullSecond.currentSwitch.setCondition(nullSecondReference);
  assert.equal(
    errorName(() =>
      SwitchStatementMaker.makeSwitchString(
        recordingMaker([]),
        nullSecond.statements,
        nullSecond.currentSwitch,
      ),
    ),
    "NullPointerException",
  );
  assert.equal(nullSecond.statements.size(), 5);
});

test("makeSwitchString retains disabled-assertion null failure behavior", () => {
  const scenario = stringScenario();
  scenario.previousSwitch.getBlocks().set(
    0,
    new SwitchStatementLabelBlock(
      new SwitchStatementExpressionLabel(
        new IntegerConstantExpression(PrimitiveType.TYPE_INT, 0),
      ),
      null,
    ),
  );

  assert.equal(
    errorName(() =>
      SwitchStatementMaker.makeSwitchString(
        recordingMaker([]),
        scenario.statements,
        scenario.currentSwitch,
      ),
    ),
    "NullPointerException",
  );
  assert.equal(scenario.statements.size(), 5);
});

test("makeSwitchEnum recognizes javac switch maps after the matching field assignment", () => {
  const mapOwner = "example/Outer$1";
  const mapType = PrimitiveType.TYPE_INT.createType(1);
  const mapExpression = new FieldReferenceExpression(
    mapType,
    NoExpression.NO_EXPRESSION,
    mapOwner,
    "$SwitchMap$example$TestEnum",
    "[I",
  );
  const scenario = enumSwitchScenario(mapExpression);
  const syntheticBody = body(mapOwner);
  const differentMap = new FieldReferenceExpression(
    mapType,
    NoExpression.NO_EXPRESSION,
    mapOwner,
    "$SwitchMap$other",
    "[I",
  );
  const statements = new Statements(
    new ExpressionStatement(
      assignment(
        0,
        mapType,
        differentMap,
        new IntegerConstantExpression(PrimitiveType.TYPE_INT, 0),
      ),
    ),
    new ExpressionStatement(
      assignment(
        0,
        mapType,
        mapExpression,
        new IntegerConstantExpression(PrimitiveType.TYPE_INT, 0),
      ),
    ),
    enumMappingTry(mapExpression, scenario.enumType, "A", 1),
    enumMappingTry(mapExpression, scenario.enumType, "B", 2),
  );
  syntheticBody.setMethodDeclarations(
    new DefaultList([methodDeclaration(syntheticBody, "<clinit>", statements)]),
  );
  const syntheticType = new ClassFileClassDeclaration(
    null,
    0,
    mapOwner,
    "1",
    null,
    ObjectType.TYPE_OBJECT,
    null,
    syntheticBody,
  );
  const outerBody = body("example/Outer");
  outerBody.setInnerTypeDeclarations(new DefaultList([syntheticType]));

  SwitchStatementMaker.makeSwitchEnum(outerBody, scenario.switchStatement);

  assert.equal(scenario.switchStatement.getCondition(), scenario.enumExpression);
  const first = labelExpression(scenario.labels[0]!);
  const second = labelExpression(scenario.labels[1]!);
  const missing = labelExpression(scenario.labels[2]!);
  assert.ok(first instanceof EnumConstantReferenceExpression);
  assert.ok(second instanceof EnumConstantReferenceExpression);
  assert.ok(missing instanceof EnumConstantReferenceExpression);
  assert.equal(first.getName(), "A");
  assert.equal(second.getName(), "B");
  assert.equal(missing.getName() as unknown, null);
  assert.equal(first.getObjectType(), scenario.enumType);
  assert.equal(second.getObjectType(), scenario.enumType);
  assert.equal(first.getLineNumber(), 40);
});

test("makeSwitchEnum recognizes Eclipse table methods from statement index three", () => {
  const mapType = PrimitiveType.TYPE_INT.createType(1);
  const methodName = "$SWITCH_TABLE$example$TestEnum";
  const mapExpression = new MethodInvocationExpression(
    mapType,
    NoExpression.NO_EXPRESSION,
    "example/Outer",
    methodName,
    "()[I",
  );
  const scenario = enumSwitchScenario(mapExpression);
  const outerBody = body("example/Outer");
  const prefix: Statement[] = [
    ReturnStatement.RETURN,
    ReturnStatement.RETURN,
    ReturnStatement.RETURN,
  ];
  const matchingStatements = new Statements([
    ...prefix,
    enumMappingTry(mapExpression, scenario.enumType, "A", 1),
    enumMappingTry(mapExpression, scenario.enumType, "B", 2),
  ]);
  const skipped = methodDeclaration(
    outerBody,
    "$SWITCH_TABLE$other",
    new Statements(),
  );
  const matching = methodDeclaration(
    outerBody,
    methodName,
    matchingStatements,
  );
  outerBody.setMethodDeclarations(new DefaultList([skipped, matching]));

  SwitchStatementMaker.makeSwitchEnum(outerBody, scenario.switchStatement);

  assert.equal(scenario.switchStatement.getCondition(), scenario.enumExpression);
  assert.equal(
    (labelExpression(scenario.labels[0]!) as EnumConstantReferenceExpression).getName(),
    "A",
  );
  assert.equal(
    (labelExpression(scenario.labels[1]!) as EnumConstantReferenceExpression).getName(),
    "B",
  );
});

test("makeSwitchEnum stops mapping at the first non-try statement", () => {
  const mapOwner = "example/Outer$2";
  const mapType = PrimitiveType.TYPE_INT.createType(1);
  const mapExpression = new FieldReferenceExpression(
    mapType,
    NoExpression.NO_EXPRESSION,
    mapOwner,
    "$SwitchMap$example$TestEnum",
    "[I",
  );
  const scenario = enumSwitchScenario(mapExpression);
  const syntheticBody = body(mapOwner);
  const statements = new Statements(
    new ExpressionStatement(
      assignment(
        0,
        mapType,
        mapExpression,
        new IntegerConstantExpression(PrimitiveType.TYPE_INT, 0),
      ),
    ),
    enumMappingTry(mapExpression, scenario.enumType, "A", 1),
    ReturnStatement.RETURN,
    enumMappingTry(mapExpression, scenario.enumType, "B", 2),
  );
  syntheticBody.setMethodDeclarations(
    new DefaultList([methodDeclaration(syntheticBody, "<clinit>", statements)]),
  );
  const outerBody = body("example/Outer");
  outerBody.setInnerTypeDeclarations(
    new DefaultList([
      new ClassFileClassDeclaration(
        null,
        0,
        mapOwner,
        "2",
        null,
        ObjectType.TYPE_OBJECT,
        null,
        syntheticBody,
      ),
    ]),
  );

  SwitchStatementMaker.makeSwitchEnum(outerBody, scenario.switchStatement);

  assert.equal(
    (labelExpression(scenario.labels[0]!) as EnumConstantReferenceExpression).getName(),
    "A",
  );
  assert.equal(
    (labelExpression(scenario.labels[1]!) as EnumConstantReferenceExpression).getName() as unknown,
    null,
  );
});

test("makeSwitchEnum leaves unmatched javac and Eclipse patterns untouched", () => {
  const mapType = PrimitiveType.TYPE_INT.createType(1);
  const javacMap = new FieldReferenceExpression(
    mapType,
    NoExpression.NO_EXPRESSION,
    "example/Missing$1",
    "$SwitchMap$example$TestEnum",
    "[I",
  );
  const javac = enumSwitchScenario(javacMap);
  const javacLabels = javac.labels.map((label) => label.getExpression());
  SwitchStatementMaker.makeSwitchEnum(body("example/Outer"), javac.switchStatement);
  assert.equal(javac.switchStatement.getCondition().getExpression(), javacMap);
  assert.deepEqual(
    javac.labels.map((label) => label.getExpression()),
    javacLabels,
  );

  const methodName = "$SWITCH_TABLE$example$TestEnum";
  const eclipseMap = new MethodInvocationExpression(
    mapType,
    NoExpression.NO_EXPRESSION,
    "example/Outer",
    methodName,
    "()[I",
  );
  const eclipse = enumSwitchScenario(eclipseMap);
  const eclipseBody = body("example/Outer");
  eclipseBody.setMethodDeclarations(
    new DefaultList([
      methodDeclaration(eclipseBody, "$SWITCH_TABLE$other", new Statements()),
    ]),
  );
  SwitchStatementMaker.makeSwitchEnum(eclipseBody, eclipse.switchStatement);
  assert.equal(eclipse.switchStatement.getCondition().getExpression(), eclipseMap);
});
