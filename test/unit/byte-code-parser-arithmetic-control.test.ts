import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { SwitchStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileCmpExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileCmpExpression.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import type { AbstractTypeParametersToTypeArgumentsBinder } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/AbstractTypeParametersToTypeArgumentsBinder.ts";
import { ByteCodeParser } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeParser.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";

interface EnvironmentOptions {
  readonly inverse?: boolean;
  readonly lineNumbers?: readonly number[];
  readonly localVariableMaker?: LocalVariableMaker;
  readonly returnedType?: Type | null;
}

interface Environment {
  readonly parser: ByteCodeParser;
  readonly basicBlock: BasicBlock;
  readonly statements: Statements;
  readonly stack: DefaultStack<Expression>;
}

function executableStub(returnedType: Type | null): ClassFileConstructorOrMethodDeclaration {
  return {
    getFlags: () => 0,
    getReturnedType: () => returnedType,
    getBindings: () => null,
    getTypeBounds: () => new Map<string, BaseType>(),
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

function environment(code: readonly number[], options: EnvironmentOptions = {}): Environment {
  const classFile = new ClassFile(48, 0, 0, "sample/Owner", "java/lang/Object", null, null, null, null);
  const method = new Method(0, "sample", "()V", new Map([
    ["Code", new AttributeCode(8, 8, Uint8Array.from(code), null, null)],
  ]), new ConstantPool([null]));
  const cfg = new ControlFlowGraph(method);
  cfg.setOffsetToLineNumbers(
    options.lineNumbers === undefined
      ? Array.from({ length: code.length }, () => 71)
      : Array.from(options.lineNumbers),
  );
  const parser = new ByteCodeParser(
    new TypeMaker(new MemoryLoader()),
    options.localVariableMaker ?? (null as unknown as LocalVariableMaker),
    classFile,
    null as unknown as ClassFileBodyDeclaration,
    executableStub(options.returnedType ?? null),
  );
  Reflect.set(parser, "typeParametersToTypeArgumentsBinder", {
    bindParameterTypesWithArgumentTypes(): void {},
  } as unknown as AbstractTypeParametersToTypeArgumentsBinder);
  const basicBlock = cfg.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, code.length);
  basicBlock.setInverseCondition(options.inverse ?? false);
  return {
    parser,
    basicBlock,
    statements: new Statements(),
    stack: new DefaultStack<Expression>(),
  };
}

function parse(current: Environment): void {
  current.parser.parse(current.basicBlock, current.statements, current.stack);
}

function integer(lineNumber: number, type: PrimitiveType = PrimitiveType.TYPE_INT): IntegerConstantExpression {
  return new IntegerConstantExpression(lineNumber, type, lineNumber);
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

function int32(value: number): number[] {
  return [value >>> 24, value >>> 16, value >>> 8, value].map((item) => item & 255);
}

test("ByteCodeParser maps arithmetic, negation, shifts, and bitwise operators exactly", () => {
  const arithmetic = [
    [96, "+", 6, PrimitiveType.TYPE_INT], [97, "+", 6, PrimitiveType.TYPE_LONG],
    [98, "+", 6, PrimitiveType.TYPE_FLOAT], [99, "+", 6, PrimitiveType.TYPE_DOUBLE],
    [100, "-", 6, PrimitiveType.TYPE_INT], [101, "-", 6, PrimitiveType.TYPE_LONG],
    [102, "-", 6, PrimitiveType.TYPE_FLOAT], [103, "-", 6, PrimitiveType.TYPE_DOUBLE],
    [104, "*", 5, PrimitiveType.TYPE_INT], [105, "*", 5, PrimitiveType.TYPE_LONG],
    [106, "*", 5, PrimitiveType.TYPE_FLOAT], [107, "*", 5, PrimitiveType.TYPE_DOUBLE],
    [108, "/", 5, PrimitiveType.TYPE_INT], [109, "/", 5, PrimitiveType.TYPE_LONG],
    [110, "/", 5, PrimitiveType.TYPE_FLOAT], [111, "/", 5, PrimitiveType.TYPE_DOUBLE],
    [112, "%", 5, PrimitiveType.TYPE_INT], [113, "%", 5, PrimitiveType.TYPE_LONG],
    [114, "%", 5, PrimitiveType.TYPE_FLOAT], [115, "%", 5, PrimitiveType.TYPE_DOUBLE],
  ] as const;

  for (const [opcode, operator, priority, type] of arithmetic) {
    const current = environment([opcode]);
    const left = integer(1, PrimitiveType.TYPE_BYTE);
    const right = integer(2, PrimitiveType.TYPE_SHORT);
    current.stack.push(left);
    current.stack.push(right);
    parse(current);
    const result = current.stack.pop();
    assert.ok(result instanceof BinaryOperatorExpression, `opcode ${String(opcode)}`);
    assert.equal(result.getLeftExpression(), left);
    assert.equal(result.getOperator(), operator);
    assert.equal(result.getRightExpression(), right);
    assert.equal(result.getPriority(), priority);
    assert.equal(result.getType(), type);
  }

  for (const opcode of [116, 117, 118, 119]) {
    const current = environment([opcode]);
    const operand = integer(opcode);
    current.stack.push(operand);
    parse(current);
    const result = current.stack.pop();
    assert.ok(result instanceof PreOperatorExpression);
    assert.equal(result.getOperator(), "-");
    assert.equal(result.getExpression(), operand);
  }

  const shiftsAndBits = [
    [120, "<<", 7, PrimitiveType.TYPE_INT], [121, "<<", 7, PrimitiveType.TYPE_LONG],
    [122, ">>", 7, PrimitiveType.TYPE_INT], [123, ">>", 7, PrimitiveType.TYPE_LONG],
    [124, ">>>", 7, PrimitiveType.TYPE_INT], [125, ">>>", 7, PrimitiveType.TYPE_LONG],
    [126, "&", 10, PrimitiveType.TYPE_INT], [127, "&", 10, PrimitiveType.TYPE_LONG],
    [128, "|", 12, PrimitiveType.TYPE_INT], [129, "|", 12, PrimitiveType.TYPE_LONG],
    [130, "^", 11, PrimitiveType.TYPE_INT], [131, "^", 11, PrimitiveType.TYPE_LONG],
  ] as const;
  for (const [opcode, operator, priority, type] of shiftsAndBits) {
    const current = environment([opcode]);
    const left = integer(3);
    const right = integer(4);
    current.stack.push(left);
    current.stack.push(right);
    parse(current);
    const result = current.stack.pop();
    assert.ok(result instanceof BinaryOperatorExpression);
    assert.equal(result.getLeftExpression(), left);
    assert.equal(result.getOperator(), operator);
    assert.equal(result.getRightExpression(), right);
    assert.equal(result.getPriority(), priority);
    assert.equal(result.getType(), type);
  }
});

test("ByteCodeParser IINC preserves signed counts and Java pre/post recovery", () => {
  const variable = new PrimitiveLocalVariable(3, 0, PrimitiveType.TYPE_INT, "value");
  const calls: string[] = [];
  const maker = {
    getLocalVariable(index: number, offset: number): AbstractLocalVariable {
      calls.push(`${String(index)}@${String(offset)}`);
      return variable;
    },
  } as unknown as LocalVariableMaker;

  const increment = environment([132, 3, 1], { localVariableMaker: maker });
  parse(increment);
  assert.deepEqual(calls, ["3@1"]);
  const incrementStatement = increment.statements.getFirst();
  assert.ok(incrementStatement instanceof ExpressionStatement);
  const pre = incrementStatement.getExpression();
  assert.ok(pre instanceof PreOperatorExpression);
  assert.equal(pre.getOperator(), "++");
  const incrementReference = pre.getExpression();
  assert.ok(incrementReference instanceof ClassFileLocalVariableReferenceExpression);
  assert.equal(incrementReference.getOffset(), 1);

  const decrementByTwo = environment([132, 3, 254], { localVariableMaker: maker });
  parse(decrementByTwo);
  const binary = decrementByTwo.statements.getFirst().getExpression();
  assert.ok(binary instanceof BinaryOperatorExpression);
  assert.equal(binary.getOperator(), "-=");
  assert.equal(binary.getRightExpression().getIntegerValue(), 2);

  const post = environment([132, 3, 1], { localVariableMaker: maker });
  const loaded = new ClassFileLocalVariableReferenceExpression(71, 0, variable);
  post.stack.push(loaded);
  parse(post);
  assert.equal(post.statements.size(), 0);
  const postResult = post.stack.pop();
  assert.ok(postResult instanceof PostOperatorExpression);
  assert.equal(postResult.getExpression(), loaded);
  assert.equal(postResult.getOperator(), "++");

  const assertionDisabledPath = environment([132, 3, 2], { localVariableMaker: maker });
  assertionDisabledPath.stack.push(new ClassFileLocalVariableReferenceExpression(71, 0, variable));
  parse(assertionDisabledPath);
  assert.equal(assertionDisabledPath.stack.size(), 0);
  assert.equal(assertionDisabledPath.statements.size(), 0);
});

test("ByteCodeParser refines integer and boolean local-variable widths before binding", () => {
  const arithmetic = environment([96]);
  const arithmeticLeftVariable = new PrimitiveLocalVariable(
    1, 0, PrimitiveType.MAYBE_BOOLEAN_TYPE, "left",
  );
  const arithmeticRightVariable = new PrimitiveLocalVariable(
    2, 0, PrimitiveType.MAYBE_BOOLEAN_TYPE, "right",
  );
  arithmetic.stack.push(new ClassFileLocalVariableReferenceExpression(
    1, 0, arithmeticLeftVariable,
  ));
  arithmetic.stack.push(new ClassFileLocalVariableReferenceExpression(
    2, 0, arithmeticRightVariable,
  ));
  parse(arithmetic);
  assert.equal(arithmeticLeftVariable.getType(), PrimitiveType.MAYBE_BYTE_TYPE);
  assert.equal(arithmeticRightVariable.getType(), PrimitiveType.MAYBE_BYTE_TYPE);

  const bitwise = environment([126]);
  const booleanVariable = new PrimitiveLocalVariable(
    3, 0, PrimitiveType.MAYBE_BOOLEAN_TYPE, "flag",
  );
  const booleanReference = new ClassFileLocalVariableReferenceExpression(
    1, 0, booleanVariable,
  );
  const booleanConstant = integer(2, PrimitiveType.TYPE_BOOLEAN);
  const binderEvents: string[] = [];
  Reflect.set(bitwise.parser, "typeParametersToTypeArgumentsBinder", {
    bindParameterTypesWithArgumentTypes(type: Type, expression: Expression): void {
      binderEvents.push(`${type.getDescriptor()}:${String(expression === booleanReference ? "left" : "right")}`);
    },
  } as unknown as AbstractTypeParametersToTypeArgumentsBinder);
  bitwise.stack.push(booleanReference);
  bitwise.stack.push(booleanConstant);
  parse(bitwise);
  const result = bitwise.stack.pop();
  assert.ok(result instanceof BinaryOperatorExpression);
  assert.equal(booleanVariable.getType(), PrimitiveType.TYPE_BOOLEAN);
  assert.equal(result.getType(), PrimitiveType.TYPE_BOOLEAN);
  assert.deepEqual(binderEvents, ["Z:right", "Z:left"]);
});

test("ByteCodeParser numeric conversions preserve target types and force nested narrowing casts explicit", () => {
  const widening = [
    [133, PrimitiveType.TYPE_LONG], [134, PrimitiveType.TYPE_FLOAT],
    [135, PrimitiveType.TYPE_DOUBLE], [138, PrimitiveType.TYPE_DOUBLE],
    [141, PrimitiveType.TYPE_DOUBLE],
  ] as const;
  for (const [opcode, type] of widening) {
    const current = environment([opcode]);
    const operand = integer(1);
    current.stack.push(operand);
    parse(current);
    const result = current.stack.pop();
    assert.ok(result instanceof CastExpression);
    assert.equal(result.getType(), type);
    assert.equal(result.getExpression(), operand);
    assert.equal(result.isExplicit(), false);
  }

  const narrowing = [
    [136, PrimitiveType.TYPE_INT], [137, PrimitiveType.TYPE_FLOAT],
    [139, PrimitiveType.TYPE_INT], [140, PrimitiveType.TYPE_LONG],
    [142, PrimitiveType.TYPE_INT], [143, PrimitiveType.TYPE_LONG],
    [144, PrimitiveType.TYPE_FLOAT], [145, PrimitiveType.TYPE_BYTE],
    [146, PrimitiveType.TYPE_CHAR], [147, PrimitiveType.TYPE_SHORT],
  ] as const;
  for (const [opcode, type] of narrowing) {
    const current = environment([opcode]);
    const leaf = integer(1);
    const inner = new CastExpression(1, PrimitiveType.TYPE_LONG, leaf, false);
    const outer = new CastExpression(1, PrimitiveType.TYPE_DOUBLE, inner, false);
    current.stack.push(outer);
    parse(current);
    const result = current.stack.pop();
    assert.ok(result instanceof CastExpression);
    assert.equal(result.getType(), type);
    assert.equal(result.getExpression(), outer);
    assert.equal(result.isExplicit(), true);
    assert.equal(outer.isExplicit(), true);
    assert.equal(inner.isExplicit(), true);
  }
});

test("ByteCodeParser comparison and IF families preserve operand order, inversion, and zero/null forms", () => {
  for (const opcode of [148, 149, 150, 151, 152]) {
    const current = environment([opcode]);
    const left = integer(1);
    const right = integer(2);
    current.stack.push(left);
    current.stack.push(right);
    parse(current);
    const result = current.stack.pop();
    assert.ok(result instanceof ClassFileCmpExpression);
    assert.equal(result.getLeftExpression(), left);
    assert.equal(result.getRightExpression(), right);
  }

  const cmpIf = environment([153, 0, 0]);
  const left = integer(1, PrimitiveType.TYPE_LONG);
  const right = integer(2, PrimitiveType.TYPE_LONG);
  cmpIf.stack.push(new ClassFileCmpExpression(5, left, right));
  parse(cmpIf);
  const cmpCondition = cmpIf.stack.pop();
  assert.ok(cmpCondition instanceof BinaryOperatorExpression);
  assert.equal(cmpCondition.getLeftExpression(), left);
  assert.equal(cmpCondition.getOperator(), "==");
  assert.equal(cmpCondition.getRightExpression(), right);
  assert.equal(cmpCondition.getPriority(), 8);

  const branchOperators = [
    [153, "=="], [154, "!="], [155, "<"],
    [156, ">="], [157, ">"], [158, "<="],
  ] as const;
  for (const [opcode, operator] of branchOperators) {
    const current = environment([opcode, 0, 0]);
    const operand = integer(9);
    current.stack.push(operand);
    parse(current);
    const result = current.stack.pop();
    assert.ok(result instanceof BinaryOperatorExpression);
    assert.equal(result.getLeftExpression(), operand);
    assert.equal(result.getOperator(), operator);
    assert.equal(result.getRightExpression().getIntegerValue(), 0);
  }

  const inverse = environment([155, 0, 0], { inverse: true });
  inverse.stack.push(integer(1));
  parse(inverse);
  assert.equal(inverse.stack.pop().getOperator(), ">=");

  const bool = environment([153, 0, 0]);
  const booleanOperand = integer(1, PrimitiveType.TYPE_BOOLEAN);
  bool.stack.push(booleanOperand);
  parse(bool);
  const booleanCondition = bool.stack.pop();
  assert.ok(booleanCondition instanceof PreOperatorExpression);
  assert.equal(booleanCondition.getOperator(), "!");
  assert.equal(booleanCondition.getExpression(), booleanOperand);

  const object = environment([154, 0, 0]);
  const objectOperand = new ThisExpression(1, ObjectType.TYPE_OBJECT);
  object.stack.push(objectOperand);
  parse(object);
  const objectCondition = object.stack.pop();
  assert.ok(objectCondition instanceof BinaryOperatorExpression);
  assert.equal(objectCondition.getOperator(), "!=");
  assert.ok(objectCondition.getRightExpression() instanceof NullExpression);
  assert.equal(objectCondition.getRightExpression().getType(), ObjectType.TYPE_OBJECT);

  const pairOperators = [
    [159, "=="], [160, "!="], [161, "<"], [162, ">="],
    [163, ">"], [164, "<="], [165, "=="], [166, "!="],
  ] as const;
  for (const [opcode, operator] of pairOperators) {
    const current = environment([opcode, 0, 0]);
    const pairLeft = integer(1);
    const pairRight = integer(2);
    current.stack.push(pairLeft);
    current.stack.push(pairRight);
    parse(current);
    const result = current.stack.pop();
    assert.ok(result instanceof BinaryOperatorExpression);
    assert.equal(result.getLeftExpression(), pairLeft);
    assert.equal(result.getOperator(), operator);
    assert.equal(result.getRightExpression(), pairRight);
  }
});

test("ByteCodeParser branch markers and switch decoding preserve identity and consumption timing", () => {
  const firstJsr = environment([168, 0, 0]);
  const secondJsr = environment([168, 0, 0]);
  parse(firstJsr);
  parse(secondJsr);
  const firstMarker = firstJsr.stack.pop();
  const secondMarker = secondJsr.stack.pop();
  assert.equal(firstMarker, secondMarker);
  assert.equal(firstMarker.getType(), PrimitiveType.TYPE_VOID);
  assert.equal(firstMarker.toString(), "JsrReturnAddressExpression{}");

  for (const code of [[167, 0, 0], [169, 0]]) {
    const current = environment(code);
    const preserved = integer(1);
    current.stack.push(preserved);
    parse(current);
    assert.equal(current.stack.pop(), preserved);
    assert.equal(current.statements.size(), 0);
  }

  const tableCode = [170, 0, 0, 0, ...int32(0), ...int32(1), ...int32(2), ...int32(10), ...int32(20)];
  const table = environment(tableCode);
  const tableCondition = integer(8);
  table.stack.push(tableCondition);
  parse(table);
  const tableStatement = table.statements.getFirst();
  assert.ok(tableStatement instanceof SwitchStatement);
  assert.equal(tableStatement.getCondition(), tableCondition);
  assert.equal(tableStatement.getBlocks().size(), 0);

  const lookupCode = [171, 0, 0, 0, ...int32(0), ...int32(1), ...int32(7), ...int32(10)];
  const lookup = environment(lookupCode);
  const lookupCondition = integer(9);
  lookup.stack.push(lookupCondition);
  parse(lookup);
  const lookupStatement = lookup.statements.getFirst();
  assert.ok(lookupStatement instanceof SwitchStatement);
  assert.equal(lookupStatement.getCondition(), lookupCondition);
  assert.equal(lookupStatement.getBlocks().size(), 0);

  const truncated = environment([170, 0, 0, 0, ...int32(0)]);
  const stillPresent = integer(10);
  truncated.stack.push(stillPresent);
  assertJavaError(() => parse(truncated), "ArrayIndexOutOfBoundsException");
  assert.equal(truncated.stack.pop(), stillPresent);

  const negativeLookup = environment([171, 0, 0, 0, ...int32(0), ...int32(-2)]);
  negativeLookup.stack.push(integer(11));
  assertJavaError(() => parse(negativeLookup), "IllegalArgumentException");
  assert.equal(negativeLookup.stack.size(), 0);
});

test("ByteCodeParser return instructions bind, rewrite immediate assignments, and reuse RETURN", () => {
  const binderEvents: string[] = [];
  const direct = environment([172], { returnedType: PrimitiveType.TYPE_LONG });
  Reflect.set(direct.parser, "typeParametersToTypeArgumentsBinder", {
    bindParameterTypesWithArgumentTypes(type: Type, expression: Expression): void {
      binderEvents.push(`${type.getDescriptor()}:${String(expression.getLineNumber())}`);
    },
  } as unknown as AbstractTypeParametersToTypeArgumentsBinder);
  const value = integer(12);
  direct.stack.push(value);
  parse(direct);
  assert.deepEqual(binderEvents, ["J:12"]);
  const directReturn = direct.statements.getFirst();
  assert.ok(directReturn instanceof ReturnExpressionStatement);
  assert.equal(directReturn.getLineNumber(), 12);
  assert.equal(directReturn.getExpression(), value);

  const variable = new PrimitiveLocalVariable(1, 0, PrimitiveType.TYPE_INT, "result");
  const removed: AbstractLocalVariable[] = [];
  const maker = {
    removeLocalVariable(localVariable: AbstractLocalVariable): void {
      removed.push(localVariable);
    },
  } as unknown as LocalVariableMaker;
  const collapsed = environment([176], {
    localVariableMaker: maker,
    returnedType: PrimitiveType.TYPE_INT,
  });
  const left = new ClassFileLocalVariableReferenceExpression(20, 0, variable);
  const right = integer(20);
  collapsed.statements.add(new ExpressionStatement(
    new BinaryOperatorExpression(20, PrimitiveType.TYPE_INT, left, "=", right, 16),
  ));
  collapsed.stack.push(new ClassFileLocalVariableReferenceExpression(20, 1, variable));
  parse(collapsed);
  assert.deepEqual(removed, [variable]);
  assert.equal(collapsed.statements.size(), 1);
  const collapsedReturn = collapsed.statements.getFirst();
  assert.ok(collapsedReturn instanceof ReturnExpressionStatement);
  assert.equal(collapsedReturn.getExpression(), right);

  const voidReturn = environment([177]);
  parse(voidReturn);
  assert.equal(voidReturn.statements.getFirst(), ReturnStatement.RETURN);
});

test("ByteCodeParser arithmetic/control failures retain destructive Java timing", () => {
  const underflow = environment([96]);
  underflow.stack.push(integer(1));
  assertJavaError(() => parse(underflow), "ArrayIndexOutOfBoundsException");
  assert.equal(underflow.stack.size(), -1);

  const nullIf = environment([153, 0, 0]);
  nullIf.stack.push(null as unknown as Expression);
  assertJavaError(() => parse(nullIf), "NullPointerException");
  assert.equal(nullIf.stack.size(), 0);

  const nullStatements = environment([172], { returnedType: PrimitiveType.TYPE_INT });
  nullStatements.stack.push(integer(1));
  assertJavaError(
    () => nullStatements.parser.parse(
      nullStatements.basicBlock,
      null as unknown as Statements,
      nullStatements.stack,
    ),
    "NullPointerException",
  );
  assert.equal(nullStatements.stack.size(), 0);
});
