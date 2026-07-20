import assert from "node:assert/strict";
import test from "node:test";

import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { IfElseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfElseStatement.ts";
import { IfStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { SynchronizedStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/SynchronizedStatement.ts";
import {
  TryStatement,
  TryStatementCatchClause,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileMonitorEnterStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileMonitorEnterStatement.ts";
import { ClassFileMonitorExitStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileMonitorExitStatement.ts";
import { ClassFileTryStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileTryStatement.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { SynchronizedStatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/SynchronizedStatementMaker.ts";
import { TryWithResourcesStatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TryWithResourcesStatementMaker.ts";
import type { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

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

function recordingMaker(removed: AbstractLocalVariable[]): LocalVariableMaker {
  return {
    removeLocalVariable(localVariable: AbstractLocalVariable): void {
      removed.push(localVariable);
    },
  } as unknown as LocalVariableMaker;
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error) {
    return error instanceof Error ? error.name : "unknown";
  }
}

function notNull(
  lineNumber: number,
  localVariable: AbstractLocalVariable,
): BinaryOperatorExpression {
  return new BinaryOperatorExpression(
    lineNumber,
    PrimitiveType.TYPE_BOOLEAN,
    reference(lineNumber, localVariable),
    "!=",
    new NullExpression(localVariable.getType()),
    9,
  );
}

function closeInvocation(
  lineNumber: number,
  resource: AbstractLocalVariable,
): MethodInvocationExpression {
  return new MethodInvocationExpression(
    lineNumber,
    PrimitiveType.TYPE_VOID,
    reference(lineNumber, resource),
    "java/lang/AutoCloseable",
    "close",
    "()V",
  );
}

function closeResourceInvocation(
  lineNumber: number,
  throwable: AbstractLocalVariable,
  resource: AbstractLocalVariable,
): MethodInvocationExpression {
  return new MethodInvocationExpression(
    lineNumber,
    PrimitiveType.TYPE_VOID,
    NoExpression.NO_EXPRESSION,
    "example/Test",
    "$closeResource",
    "(Ljava/lang/Throwable;Ljava/lang/AutoCloseable;)V",
    new Expressions(
      reference(lineNumber, throwable),
      reference(lineNumber, resource),
    ),
  );
}

function throwableCatches(): DefaultList<TryStatementCatchClause | null> {
  return new DefaultList([
    new TryStatement.CatchClause(
      0,
      ObjectType.TYPE_THROWABLE,
      "ignored",
      new Statements(),
    ),
  ]);
}

test("SynchronizedStatementMaker restores the monitor and removes matching exits recursively", () => {
  const synthetic = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    1,
    0,
    ObjectType.TYPE_OBJECT,
    "monitor",
  );
  const other = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    2,
    0,
    ObjectType.TYPE_OBJECT,
    "other",
  );
  const monitor = new LocalVariableReferenceExpression(
    10,
    ObjectType.TYPE_OBJECT,
    "source",
  );
  const nested = new Statements(
    new ClassFileMonitorExitStatement(reference(10, synthetic)),
    new ClassFileMonitorExitStatement(reference(10, other)),
  );
  const tryStatements = new Statements(
    new ClassFileMonitorExitStatement(reference(10, synthetic)),
    new IfStatement(new NullExpression(ObjectType.TYPE_OBJECT), nested),
  );
  const statements = new Statements(
    new ExpressionStatement(
      assignment(
        10,
        ObjectType.TYPE_OBJECT,
        reference(10, synthetic),
        monitor,
      ),
    ),
    new ClassFileMonitorEnterStatement(reference(10, synthetic)),
  );
  const removed: AbstractLocalVariable[] = [];

  const result = SynchronizedStatementMaker.make(
    recordingMaker(removed),
    statements,
    tryStatements,
  );

  assert.ok(result instanceof SynchronizedStatement);
  assert.equal(result.getMonitor(), monitor);
  assert.equal(result.getStatements(), tryStatements);
  assert.equal(statements.size(), 0);
  assert.equal(tryStatements.size(), 1);
  assert.equal(nested.size(), 1);
  assert.equal(nested.getFirst().getMonitor().getName(), "other");
  assert.deepEqual(removed, [synthetic]);
});

test("TryWithResourcesStatementMaker recognizes the $closeResource pattern", () => {
  const resourceType = new ObjectType(
    "java/io/FileInputStream",
    "java.io.FileInputStream",
    "FileInputStream",
  );
  const resource = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    1,
    0,
    resourceType,
    "input",
  );
  const throwable = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    2,
    0,
    ObjectType.TYPE_THROWABLE,
    "throwable",
  );
  const initializer = new LocalVariableReferenceExpression(
    12,
    resourceType,
    "initializer",
  );
  const statements = new Statements(
    new ExpressionStatement(
      assignment(12, resourceType, reference(12, resource), initializer),
    ),
    new ExpressionStatement(
      assignment(
        12,
        ObjectType.TYPE_THROWABLE,
        reference(12, throwable),
        new NullExpression(ObjectType.TYPE_THROWABLE),
      ),
    ),
  );
  const tryStatements = new Statements(ReturnStatement.RETURN);
  const catchClauses = new DefaultList([
    new TryStatement.CatchClause(
      0,
      ObjectType.TYPE_THROWABLE,
      "ignored",
      new Statements(),
    ),
  ]);
  const closeResource = new MethodInvocationExpression(
    12,
    PrimitiveType.TYPE_VOID,
    NoExpression.NO_EXPRESSION,
    "example/Test",
    "$closeResource",
    "(Ljava/lang/Throwable;Ljava/lang/AutoCloseable;)V",
    new Expressions(reference(12, throwable), reference(12, resource)),
  );
  const finallyStatements = new Statements(
    new ExpressionStatement(closeResource),
  );
  const removed: AbstractLocalVariable[] = [];

  const result = TryWithResourcesStatementMaker.make(
    recordingMaker(removed),
    statements,
    tryStatements,
    catchClauses,
    finallyStatements,
  );

  assert.ok(result instanceof ClassFileTryStatement);
  assert.equal(result.getTryStatements(), tryStatements);
  assert.equal(result.getFinallyStatements(), finallyStatements);
  assert.equal(result.getCatchClauses(), null);
  assert.equal(result.getResources().size(), 1);
  const declaredResource = result.getResources().getFirst();
  assert.equal(declaredResource.getType(), resourceType);
  assert.equal(declaredResource.getName(), "input");
  assert.equal(declaredResource.getExpression(), initializer);
  assert.equal(statements.size(), 0);
  assert.equal(resource.isDeclared(), true);
  assert.deepEqual(removed, [throwable]);
});

test("SynchronizedStatementMaker accepts the monitor assignment directly", () => {
  const synthetic = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    3,
    0,
    ObjectType.TYPE_OBJECT,
    "monitor",
  );
  const monitor = new LocalVariableReferenceExpression(
    20,
    ObjectType.TYPE_OBJECT,
    "source",
  );
  const statements = new Statements(
    new ClassFileMonitorEnterStatement(
      assignment(
        20,
        ObjectType.TYPE_OBJECT,
        reference(20, synthetic),
        monitor,
      ),
    ),
  );
  const tryStatements = new Statements(
    new ClassFileMonitorExitStatement(reference(20, synthetic)),
  );
  const removed: AbstractLocalVariable[] = [];

  const result = SynchronizedStatementMaker.make(
    recordingMaker(removed),
    statements,
    tryStatements,
  );

  assert.equal(result.getMonitor(), monitor);
  assert.equal(statements.size(), 0);
  assert.equal(tryStatements.size(), 0);
  assert.deepEqual(removed, [synthetic]);
});

test("SynchronizedStatementMaker preserves destructive order on a false local-reference cast", () => {
  const synthetic = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    4,
    0,
    ObjectType.TYPE_OBJECT,
    "monitor",
  );
  const falseLocal = new LocalVariableReferenceExpression(
    30,
    ObjectType.TYPE_OBJECT,
    "structuralOnly",
  );
  const statements = new Statements(
    new ExpressionStatement(
      assignment(
        30,
        ObjectType.TYPE_OBJECT,
        reference(30, synthetic),
        new NullExpression(ObjectType.TYPE_OBJECT),
      ),
    ),
    new ClassFileMonitorEnterStatement(falseLocal),
  );

  assert.equal(
    errorName(() =>
      SynchronizedStatementMaker.make(
        recordingMaker([]),
        statements,
        new Statements(),
      ),
    ),
    "ClassCastException",
  );
  assert.equal(statements.size(), 0);
});

test("SynchronizedStatementMaker delegates a missing synthetic local after traversal", () => {
  const local = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    5,
    0,
    ObjectType.TYPE_OBJECT,
    "local",
  );
  const statements = new Statements(
    new ExpressionStatement(new NullExpression(ObjectType.TYPE_OBJECT)),
    new ClassFileMonitorEnterStatement(reference(40, local)),
  );
  const tryStatements = new Statements(
    new ClassFileMonitorExitStatement(reference(40, local)),
  );
  const observed: Array<AbstractLocalVariable | null> = [];
  const maker = {
    removeLocalVariable(value: AbstractLocalVariable | null): void {
      observed.push(value);
      if (value === null) {
        const error = new Error();
        error.name = "NullPointerException";
        throw error;
      }
    },
  } as unknown as LocalVariableMaker;

  assert.equal(
    errorName(() =>
      SynchronizedStatementMaker.make(maker, statements, tryStatements),
    ),
    "NullPointerException",
  );
  assert.equal(statements.size(), 0);
  assert.equal(tryStatements.size(), 1);
  assert.deepEqual(observed, [null]);
});

test("TryWithResourcesStatementMaker recognizes javac addSuppressed cleanup", () => {
  const resourceType = new ObjectType(
    "java/io/InputStream",
    "java.io.InputStream",
    "InputStream",
  );
  const resource = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    6,
    0,
    resourceType,
    "input",
  );
  const throwable = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    7,
    0,
    ObjectType.TYPE_THROWABLE,
    "primary",
  );
  const initializer = new LocalVariableReferenceExpression(
    50,
    resourceType,
    "initializer",
  );
  const statements = new Statements(
    new ExpressionStatement(
      assignment(50, resourceType, reference(50, resource), initializer),
    ),
    new ExpressionStatement(
      assignment(
        50,
        ObjectType.TYPE_THROWABLE,
        reference(50, throwable),
        new NullExpression(ObjectType.TYPE_THROWABLE),
      ),
    ),
  );
  const addSuppressed = new MethodInvocationExpression(
    50,
    PrimitiveType.TYPE_VOID,
    reference(50, throwable),
    "java/lang/Throwable",
    "addSuppressed",
    "(Ljava/lang/Throwable;)V",
    reference(50, throwable),
  );
  const closeTry = new TryStatement(
    new Statements(new ExpressionStatement(closeInvocation(50, resource))),
    new DefaultList([
      new TryStatement.CatchClause(
        0,
        ObjectType.TYPE_THROWABLE,
        "suppressed",
        new Statements(new ExpressionStatement(addSuppressed)),
      ),
    ]),
    null,
  );
  const cleanup = new IfElseStatement(
    notNull(50, throwable),
    new Statements(closeTry),
    new Statements(new ExpressionStatement(closeInvocation(50, resource))),
  );
  const finallyStatements = new Statements(
    new IfStatement(notNull(50, resource), new Statements(cleanup)),
  );
  const removed: AbstractLocalVariable[] = [];

  const result = TryWithResourcesStatementMaker.make(
    recordingMaker(removed),
    statements,
    new Statements(ReturnStatement.RETURN),
    throwableCatches(),
    finallyStatements,
  );

  assert.ok(result instanceof ClassFileTryStatement);
  assert.equal(result.getResources().getFirst().getExpression(), initializer);
  assert.equal(statements.size(), 0);
  assert.equal(resource.isDeclared(), true);
  assert.deepEqual(removed, [throwable]);
});

test("TryWithResourcesStatementMaker returns null without mutation when identities do not match", () => {
  const resourceType = ObjectType.TYPE_OBJECT;
  const resource = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    8,
    1,
    resourceType,
    "resource",
  );
  const otherResource = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    9,
    1,
    resourceType,
    "other",
  );
  const throwable = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    10,
    1,
    ObjectType.TYPE_THROWABLE,
    "throwable",
  );
  const statements = new Statements(
    new ExpressionStatement(
      assignment(
        60,
        resourceType,
        reference(60, resource),
        new NullExpression(resourceType),
      ),
    ),
    new ExpressionStatement(
      assignment(
        60,
        ObjectType.TYPE_THROWABLE,
        reference(60, throwable),
        new NullExpression(ObjectType.TYPE_THROWABLE),
      ),
    ),
  );
  const finallyStatements = new Statements(
    new ExpressionStatement(
      closeResourceInvocation(60, throwable, otherResource),
    ),
  );
  const removed: AbstractLocalVariable[] = [];

  const result = TryWithResourcesStatementMaker.make(
    recordingMaker(removed),
    statements,
    new Statements(),
    throwableCatches(),
    finallyStatements,
  );

  assert.equal(result, null);
  assert.equal(statements.size(), 2);
  assert.equal(resource.isDeclared(), false);
  assert.deepEqual(removed, []);
});

test("TryWithResourcesStatementMaker preserves short-circuit null fallback", () => {
  const result = TryWithResourcesStatementMaker.make(
    null as unknown as LocalVariableMaker,
    new Statements(),
    new Statements(),
    null as unknown as DefaultList<TryStatementCatchClause | null>,
    null,
  );

  assert.equal(result, null);
});

test("TryWithResourcesStatementMaker exposes destructive mutation before resource type cast failure", () => {
  const resource = new PrimitiveLocalVariable(
    11,
    0,
    PrimitiveType.TYPE_INT,
    "resource",
  );
  const throwable = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    12,
    0,
    ObjectType.TYPE_THROWABLE,
    "throwable",
  );
  const statements = new Statements(
    new ExpressionStatement(
      assignment(
        70,
        PrimitiveType.TYPE_INT,
        reference(70, resource),
        new NullExpression(ObjectType.TYPE_OBJECT),
      ),
    ),
    new ExpressionStatement(
      assignment(
        70,
        ObjectType.TYPE_THROWABLE,
        reference(70, throwable),
        new NullExpression(ObjectType.TYPE_THROWABLE),
      ),
    ),
  );
  const removed: AbstractLocalVariable[] = [];

  assert.equal(
    errorName(() =>
      TryWithResourcesStatementMaker.make(
        recordingMaker(removed),
        statements,
        new Statements(),
        throwableCatches(),
        new Statements(
          new ExpressionStatement(
            closeResourceInvocation(70, throwable, resource),
          ),
        ),
      ),
    ),
    "ClassCastException",
  );
  assert.equal(statements.size(), 0);
  assert.equal(resource.isDeclared(), true);
  assert.deepEqual(removed, [throwable]);
});
