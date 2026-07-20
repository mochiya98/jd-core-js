import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import type { AbstractTypeParametersToTypeArgumentsBinder } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/AbstractTypeParametersToTypeArgumentsBinder.ts";
import { ByteCodeParser } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeParser.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";

function executableStub(): ClassFileConstructorOrMethodDeclaration {
  return {
    getFlags: () => 0,
    getReturnedType: () => null,
    getBindings: () => null,
    getTypeBounds: () => new Map<string | null, BaseType | null>(),
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

interface Context {
  readonly parser: ByteCodeParser;
  readonly basicBlock: BasicBlock;
  readonly statements: Statements;
  readonly stack: DefaultStack<Expression>;
}

class TrackingThisExpression extends ThisExpression {
  public typeReads = 0;

  public override getType(): Type {
    this.typeReads++;
    return super.getType();
  }
}

function context(opcode: number, lineNumber = 70): Context {
  const typeMaker = new TypeMaker(new MemoryLoader());
  const classFile = new ClassFile(
    48,
    0,
    0,
    "sample/Owner",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const method = new Method(
    0,
    "sample",
    "()V",
    new Map([
      ["Code", new AttributeCode(8, 8, Uint8Array.of(opcode), null, null)],
    ]),
    new ConstantPool([null]),
  );
  const cfg = new ControlFlowGraph(method);
  cfg.setOffsetToLineNumbers([lineNumber]);

  return {
    parser: new ByteCodeParser(
      typeMaker,
      null as unknown as LocalVariableMaker,
      classFile,
      null as unknown as ClassFileBodyDeclaration,
      executableStub(),
    ),
    basicBlock: cfg.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, 1),
    statements: new Statements(),
    stack: new DefaultStack<Expression>(),
  };
}

function parse(value: Context): void {
  value.parser.parse(value.basicBlock, value.statements, value.stack);
}

function value(lineNumber: number): IntegerConstantExpression {
  return new IntegerConstantExpression(lineNumber, PrimitiveType.TYPE_INT, 9);
}

function pushStoreOperands(
  current: Context,
  arrayReference: Expression,
  indexReference: Expression,
  valueReference: Expression,
): void {
  current.stack.push(arrayReference);
  current.stack.push(indexReference);
  current.stack.push(valueReference);
}

function assignment(current: Context): BinaryOperatorExpression {
  assert.equal(current.statements.size(), 1);
  const statement = current.statements.getFirst();
  assert.ok(statement instanceof ExpressionStatement);
  const expression = statement.getExpression();
  assert.ok(expression instanceof BinaryOperatorExpression);
  return expression;
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("ByteCodeParser emits array-store assignments for opcodes 79 through 86", () => {
  const cases: ReadonlyArray<readonly [number, Type, Type]> = [
    [79, PrimitiveType.TYPE_INT.createType(1), PrimitiveType.TYPE_INT],
    [80, PrimitiveType.TYPE_LONG.createType(1), PrimitiveType.TYPE_LONG],
    [81, PrimitiveType.TYPE_FLOAT.createType(1), PrimitiveType.TYPE_FLOAT],
    [82, PrimitiveType.TYPE_DOUBLE.createType(1), PrimitiveType.TYPE_DOUBLE],
    [83, ObjectType.TYPE_STRING.createType(1), ObjectType.TYPE_STRING],
    [84, PrimitiveType.TYPE_BYTE.createType(1), PrimitiveType.TYPE_BYTE],
    [85, PrimitiveType.TYPE_CHAR.createType(1), PrimitiveType.TYPE_CHAR],
    [86, PrimitiveType.TYPE_SHORT.createType(1), PrimitiveType.TYPE_SHORT],
  ];

  for (const [opcode, arrayType, assignmentType] of cases) {
    const current = context(opcode, 100 + opcode);
    const arrayReference = new ThisExpression(1, arrayType);
    const indexReference = value(2);
    const valueReference = value(3);
    pushStoreOperands(current, arrayReference, indexReference, valueReference);

    parse(current);

    assert.equal(current.stack.size(), 0, `opcode ${String(opcode)}`);
    const expression = assignment(current);
    assert.equal(expression.getLineNumber(), 100 + opcode);
    if (opcode === 83) {
      assert.equal(
        (expression.getType() as Type & { equals(other: Type): boolean })
          .equals(assignmentType),
        true,
      );
    } else {
      assert.equal(expression.getType(), assignmentType);
    }
    assert.equal(expression.getOperator(), "=");
    assert.equal(expression.getPriority(), 16);
    assert.equal(expression.getRightExpression(), valueReference);
    const left = expression.getLeftExpression();
    assert.ok(left instanceof ArrayExpression);
    assert.equal(left.getExpression(), arrayReference);
    assert.equal(left.getIndex(), indexReference);
  }
});

test("ByteCodeParser AASTORE binds the derived component type before adding the statement", () => {
  const current = context(83, 211);
  const arrayType = ObjectType.TYPE_STRING.createType(2);
  const componentType = ObjectType.TYPE_STRING.createType(1);
  const arrayReference = new ThisExpression(10, arrayType);
  const indexReference = value(11);
  const valueReference = new ThisExpression(12, ObjectType.TYPE_STRING.createType(1));
  const events: string[] = [];
  const binder = {
    bindParameterTypesWithArgumentTypes(type: Type, expression: Expression): void {
      events.push(
        `${type.getDescriptor()}:${String(expression === valueReference)}:${String(current.statements.size())}`,
      );
    },
  } as unknown as AbstractTypeParametersToTypeArgumentsBinder;
  Reflect.set(current.parser, "typeParametersToTypeArgumentsBinder", binder);
  pushStoreOperands(current, arrayReference, indexReference, valueReference);

  parse(current);

  assert.deepEqual(events, ["[Ljava/lang/String;:true:0"]);
  assert.equal(
    (assignment(current).getType() as Type & { equals(other: Type): boolean })
      .equals(componentType),
    true,
  );
});

test("ByteCodeParser AASTORE uses dimension zero when the array type already has zero dimensions", () => {
  const current = context(83, 212);
  const arrayReference = new ThisExpression(10, ObjectType.TYPE_STRING);
  const indexReference = value(11);
  const valueReference = new ThisExpression(12, ObjectType.TYPE_STRING);
  const boundTypes: Type[] = [];
  Reflect.set(current.parser, "typeParametersToTypeArgumentsBinder", {
    bindParameterTypesWithArgumentTypes(type: Type): void {
      boundTypes.push(type);
    },
  } as unknown as AbstractTypeParametersToTypeArgumentsBinder);
  pushStoreOperands(current, arrayReference, indexReference, valueReference);

  parse(current);

  assert.deepEqual(boundTypes, [ObjectType.TYPE_STRING]);
  assert.equal(assignment(current).getType(), ObjectType.TYPE_STRING);
});

test("ByteCodeParser preserves array-store destructive-pop and failure timing", () => {
  const underflow = context(79);
  underflow.stack.push(value(1));
  underflow.stack.push(value(2));
  assertJavaError(() => parse(underflow), "ArrayIndexOutOfBoundsException");
  assert.equal(underflow.stack.size(), -1);
  assert.equal(underflow.statements.size(), 0);

  const nullArray = context(79);
  pushStoreOperands(nullArray, null as unknown as Expression, value(2), value(3));
  assertJavaError(() => parse(nullArray), "NullPointerException");
  assert.equal(nullArray.stack.size(), 0);
  assert.equal(nullArray.statements.size(), 0);

  const nullType = context(83);
  pushStoreOperands(
    nullType,
    new ThisExpression(1, null as unknown as Type),
    value(2),
    value(3),
  );
  assertJavaError(() => parse(nullType), "NullPointerException");
  assert.equal(nullType.stack.size(), 0);
  assert.equal(nullType.statements.size(), 0);

  const negativeDimension = context(79);
  pushStoreOperands(
    negativeDimension,
    new ThisExpression(1, PrimitiveType.TYPE_INT),
    value(2),
    value(3),
  );
  assertJavaError(() => parse(negativeDimension), "NegativeArraySizeException");
  assert.equal(negativeDimension.stack.size(), 0);
  assert.equal(negativeDimension.statements.size(), 0);

  const binderFailure = context(83);
  const events: string[] = [];
  Reflect.set(binderFailure.parser, "typeParametersToTypeArgumentsBinder", {
    bindParameterTypesWithArgumentTypes(): void {
      events.push(`bind:${String(binderFailure.statements.size())}`);
      const error = new Error("stop");
      error.name = "BinderFailure";
      throw error;
    },
  } as unknown as AbstractTypeParametersToTypeArgumentsBinder);
  pushStoreOperands(
    binderFailure,
    new ThisExpression(1, ObjectType.TYPE_STRING.createType(1)),
    value(2),
    new ThisExpression(3, ObjectType.TYPE_STRING),
  );
  assertJavaError(() => parse(binderFailure), "BinderFailure");
  assert.deepEqual(events, ["bind:0"]);
  assert.equal(binderFailure.stack.size(), 0);
  assert.equal(binderFailure.statements.size(), 0);

  const nullStatements = context(79);
  const trackedArray = new TrackingThisExpression(
    1,
    PrimitiveType.TYPE_INT.createType(1),
  );
  pushStoreOperands(
    nullStatements,
    trackedArray,
    value(2),
    value(3),
  );
  assertJavaError(
    () => nullStatements.parser.parse(
      nullStatements.basicBlock,
      null as unknown as Statements,
      nullStatements.stack,
    ),
    "NullPointerException",
  );
  assert.equal(trackedArray.typeReads, 2);
  assert.equal(nullStatements.stack.size(), 0);
});
