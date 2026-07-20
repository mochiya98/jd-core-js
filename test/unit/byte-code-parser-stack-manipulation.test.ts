import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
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

function context(opcode: number): Context {
  const classFile = new ClassFile(48, 0, 0, "sample/Owner", "java/lang/Object", null, null, null, null);
  const method = new Method(0, "sample", "()V", new Map([
    ["Code", new AttributeCode(8, 8, Uint8Array.of(opcode), null, null)],
  ]), new ConstantPool([null]));
  const cfg = new ControlFlowGraph(method);
  cfg.setOffsetToLineNumbers([71]);
  return {
    parser: new ByteCodeParser(
      new TypeMaker(new MemoryLoader()),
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

function expression(id: number, type: Type = PrimitiveType.TYPE_INT): Expression {
  return new IntegerConstantExpression(id, type, id);
}

function parse(current: Context): void {
  current.parser.parse(current.basicBlock, current.statements, current.stack);
}

function stackValues(current: Context): Expression[] {
  const topFirst: Expression[] = [];
  while (!current.stack.isEmpty()) topFirst.push(current.stack.pop());
  return topFirst.reverse();
}

function assertStack(opcode: number, input: readonly Expression[], expected: readonly Expression[]): void {
  const current = context(opcode);
  for (const value of input) current.stack.push(value);
  parse(current);
  assert.deepEqual(stackValues(current), expected);
  assert.equal(current.statements.size(), 0);
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("ByteCodeParser POP and POP2 emit only side-effecting expressions and bind Object first", () => {
  for (const opcode of [87, 88]) {
    const current = context(opcode);
    const value = new ThisExpression(12, ObjectType.TYPE_STRING);
    const events: string[] = [];
    Reflect.set(current.parser, "typeParametersToTypeArgumentsBinder", {
      bindParameterTypesWithArgumentTypes(type: Type, argument: Expression): void {
        events.push(`${type === ObjectType.TYPE_OBJECT}:${argument === value}:${current.statements.size()}`);
      },
    } as unknown as AbstractTypeParametersToTypeArgumentsBinder);
    current.stack.push(value);
    parse(current);
    assert.deepEqual(events, ["true:true:0"]);
    assert.equal(current.stack.size(), 0);
    const statement = current.statements.getFirst();
    assert.ok(statement instanceof ExpressionStatement);
    assert.equal(statement.getExpression(), value);
  }

  const local = context(87);
  local.stack.push(new LocalVariableReferenceExpression(PrimitiveType.TYPE_INT, "i"));
  parse(local);
  assert.equal(local.statements.size(), 0);

  const field = context(88);
  field.stack.push(new FieldReferenceExpression(
    PrimitiveType.TYPE_INT,
    new ThisExpression(ObjectType.TYPE_OBJECT),
    "sample/Owner",
    "value",
    "I",
  ));
  parse(field);
  assert.equal(field.statements.size(), 0);
});

test("ByteCodeParser preserves exact identity and order for DUP and SWAP opcodes", () => {
  const v1 = expression(1);
  const v2 = expression(2);
  const v3 = expression(3);
  const v4 = expression(4);
  const l1 = expression(11, PrimitiveType.TYPE_LONG);
  const l2 = expression(12, PrimitiveType.TYPE_DOUBLE);

  assertStack(89, [v1], [v1, v1]);
  assertStack(90, [v2, v1], [v1, v2, v1]);
  assertStack(91, [l1, v1], [v1, l1, v1]);
  assertStack(91, [v3, v2, v1], [v1, v3, v2, v1]);
  assertStack(92, [l1], [l1, l1]);
  assertStack(92, [v2, v1], [v2, v1, v2, v1]);
  assertStack(93, [v2, l1], [l1, v2, l1]);
  assertStack(93, [v3, v2, v1], [v2, v1, v3, v2, v1]);
  assertStack(94, [l2, l1], [l1, l2, l1]);
  assertStack(94, [v3, v2, l1], [l1, v3, v2, l1]);
  assertStack(94, [l1, v2, v1], [v2, v1, l1, v2, v1]);
  assertStack(94, [v4, v3, v2, v1], [v2, v1, v4, v3, v2, v1]);
  assertStack(95, [v2, v1], [v1, v2]);
});

test("ByteCodeParser stack manipulation preserves destructive underflow timing", () => {
  const dupX1 = context(90);
  const value = expression(1);
  dupX1.stack.push(value);
  assertJavaError(() => parse(dupX1), "ArrayIndexOutOfBoundsException");
  assert.equal(dupX1.stack.size(), -1);
  assert.equal(dupX1.statements.size(), 0);

  const dupX2 = context(91);
  dupX2.stack.push(expression(2));
  dupX2.stack.push(expression(1));
  assertJavaError(() => parse(dupX2), "ArrayIndexOutOfBoundsException");
  assert.equal(dupX2.stack.size(), -1);

  const popNull = context(87);
  popNull.stack.push(null as unknown as Expression);
  assertJavaError(() => parse(popNull), "NullPointerException");
  assert.equal(popNull.stack.size(), 0);
});
