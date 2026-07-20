import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import { ByteCodeParser } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeParser.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";

interface LocalLookup {
  readonly index: number;
  readonly offset: number;
}

class RecordingLocalVariableMaker {
  public readonly calls: LocalLookup[] = [];
  private readonly resolve: (
    index: number,
    offset: number,
  ) => AbstractLocalVariable | null;

  public constructor(
    resolve: (index: number, offset: number) => AbstractLocalVariable | null,
  ) {
    this.resolve = resolve;
  }

  public getLocalVariable(
    index: number,
    offset: number,
  ): AbstractLocalVariable | null {
    this.calls.push({ index, offset });
    return this.resolve(index, offset);
  }
}

function executableStub(): ClassFileConstructorOrMethodDeclaration {
  return {
    getFlags: () => 0,
    getReturnedType: () => null,
    getBindings: () => null,
    getTypeBounds: () => new Map<string | null, BaseType | null>(),
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

interface ContextOptions {
  readonly methodFlags?: number;
  readonly lineNumbers?: number[];
  readonly toOffset?: number;
  readonly localVariableMaker?: RecordingLocalVariableMaker | null;
}

interface ParseContext {
  readonly parser: ByteCodeParser;
  readonly basicBlock: BasicBlock;
  readonly statements: Statements;
  readonly stack: DefaultStack<Expression>;
  readonly maker: RecordingLocalVariableMaker | null;
  readonly typeMaker: TypeMaker;
}

function context(code: number[], options: ContextOptions = {}): ParseContext {
  const typeMaker = new TypeMaker(new MemoryLoader());
  const maker = options.localVariableMaker === undefined
    ? new RecordingLocalVariableMaker(
        (index) =>
          new PrimitiveLocalVariable(
            index,
            0,
            PrimitiveType.TYPE_INT,
            `v${index}`,
          ),
      )
    : options.localVariableMaker;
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
    options.methodFlags ?? 0,
    "sample",
    "()V",
    new Map([
      [
        "Code",
        new AttributeCode(32, 16, Uint8Array.from(code), null, null),
      ],
    ]),
    new ConstantPool([null]),
  );
  const cfg = new ControlFlowGraph(method);
  cfg.setOffsetToLineNumbers(
    options.lineNumbers ?? code.map((_, index) => 100 + index),
  );
  const basicBlock = cfg.newBasicBlock(
    BasicBlock.TYPE_STATEMENTS,
    0,
    options.toOffset ?? code.length,
  );
  return {
    parser: new ByteCodeParser(
      typeMaker,
      maker as unknown as LocalVariableMaker,
      classFile,
      null as unknown as ClassFileBodyDeclaration,
      executableStub(),
    ),
    basicBlock,
    statements: new Statements(),
    stack: new DefaultStack<Expression>(),
    maker,
    typeMaker,
  };
}

function parse(parseContext: ParseContext): void {
  parseContext.parser.parse(
    parseContext.basicBlock,
    parseContext.statements,
    parseContext.stack,
  );
}

function drain(stack: DefaultStack<Expression>): Expression[] {
  const values: Expression[] = [];
  while (!stack.isEmpty()) values.unshift(stack.pop());
  return values;
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("ByteCodeParser uses source local indexes, lookup offsets, and opcode line numbers", () => {
  const explicit = context([21, 4, 22, 5, 23, 6, 24, 7, 25, 8]);
  parse(explicit);

  assert.deepEqual(explicit.maker?.calls, [
    { index: 4, offset: 1 },
    { index: 5, offset: 3 },
    { index: 6, offset: 5 },
    { index: 7, offset: 7 },
    { index: 8, offset: 9 },
  ]);
  const explicitValues = drain(explicit.stack);
  assert.deepEqual(
    explicitValues.map((value) => value.getLineNumber()),
    [100, 102, 104, 106, 108],
  );
  assert.deepEqual(
    explicitValues.map((value) =>
      (value as ClassFileLocalVariableReferenceExpression).getOffset(),
    ),
    [1, 3, 5, 7, 9],
  );

  const compactCode = Array.from({ length: 20 }, (_, index) => 26 + index);
  const compact = context(compactCode);
  parse(compact);
  assert.deepEqual(
    compact.maker?.calls,
    compactCode.map((opcode, offset) => ({
      index:
        opcode <= 29
          ? opcode - 26
          : opcode <= 33
            ? opcode - 30
            : opcode <= 37
              ? opcode - 34
              : opcode <= 41
                ? opcode - 38
                : opcode - 42,
      offset,
    })),
  );
  assert.deepEqual(
    drain(compact.stack).map((value) => value.getLineNumber()),
    compactCode.map((_, offset) => 100 + offset),
  );

  const synthetic = context([22, 3], {
    methodFlags: DeclarationFlag.SYNTHETIC,
    lineNumbers: [],
  });
  parse(synthetic);
  assert.equal(synthetic.stack.pop().getLineNumber(), 0);
});

test("ByteCodeParser substitutes this only for local zero in instance ALOAD forms", () => {
  const instanceType = new ObjectType("sample/Owner", "sample.Owner", "Owner");
  const instanceMaker = new RecordingLocalVariableMaker(
    (index, offset) =>
      new ObjectLocalVariable(
        new TypeMaker(new MemoryLoader()),
        index,
        offset,
        instanceType,
        index === 0 ? "this" : `v${index}`,
      ),
  );
  const instance = context([25, 0, 42, 25, 1, 43], {
    localVariableMaker: instanceMaker,
  });
  parse(instance);
  const instanceValues = drain(instance.stack);
  assert.ok(instanceValues[0] instanceof ThisExpression);
  assert.ok(instanceValues[1] instanceof ThisExpression);
  assert.ok(
    instanceValues[2] instanceof ClassFileLocalVariableReferenceExpression,
  );
  assert.ok(
    instanceValues[3] instanceof ClassFileLocalVariableReferenceExpression,
  );
  assert.equal(instanceValues[0]?.getType(), instanceType);
  assert.equal(instanceValues[1]?.getType(), instanceType);
  assert.deepEqual(instanceMaker.calls, [
    { index: 0, offset: 1 },
    { index: 0, offset: 2 },
    { index: 1, offset: 4 },
    { index: 1, offset: 5 },
  ]);

  const staticMaker = new RecordingLocalVariableMaker(
    (index) => new PrimitiveLocalVariable(index, 0, PrimitiveType.TYPE_INT, `v${index}`),
  );
  const staticContext = context([25, 0, 42], {
    methodFlags: DeclarationFlag.STATIC,
    localVariableMaker: staticMaker,
  });
  parse(staticContext);
  for (const value of drain(staticContext.stack)) {
    assert.ok(value instanceof ClassFileLocalVariableReferenceExpression);
  }
});

test("ByteCodeParser reuses the exact preceding IINC pre-operator on matching ILOAD", () => {
  const variable = new PrimitiveLocalVariable(
    0,
    0,
    PrimitiveType.TYPE_INT,
    "count",
  );
  const maker = new RecordingLocalVariableMaker(() => variable);
  const parseContext = context([26], {
    lineNumbers: [44],
    localVariableMaker: maker,
  });
  const reference = new ClassFileLocalVariableReferenceExpression(44, 9, variable);
  const preOperator = new PreOperatorExpression(44, "++", reference);
  parseContext.statements.add(new ExpressionStatement(preOperator));

  parse(parseContext);

  assert.equal(parseContext.statements.size(), 0);
  assert.equal(parseContext.stack.pop(), preOperator);
  assert.equal(variable.getReferences().size(), 1);
  assert.deepEqual(maker.calls, [{ index: 0, offset: 0 }]);
});

test("ByteCodeParser array reads pop index before array and preserve operand identity", () => {
  for (let opcode = 46; opcode <= 53; opcode++) {
    const parseContext = context([opcode], { lineNumbers: [700 + opcode] });
    const arrayType = PrimitiveType.TYPE_INT.createType(2) as Type;
    const array = new ThisExpression(12, arrayType);
    const index = new IntegerConstantExpression(
      13,
      PrimitiveType.TYPE_INT,
      opcode - 46,
    );
    parseContext.stack.push(array);
    parseContext.stack.push(index);

    parse(parseContext);

    const result = parseContext.stack.pop();
    assert.ok(result instanceof ArrayExpression);
    assert.equal(result.getExpression(), array);
    assert.equal(result.getIndex(), index);
    assert.equal(result.getLineNumber(), 700 + opcode);
    assert.equal(result.getType().getDimension(), 1);
    assert.equal(parseContext.stack.isEmpty(), true);
  }
});

test("ByteCodeParser preserves local-load and array-read failure ordering", () => {
  const missingOperand = context([21], { toOffset: 2 });
  assertJavaError(() => parse(missingOperand), "ArrayIndexOutOfBoundsException");

  const nullMaker = context([21, 0], { localVariableMaker: null });
  assertJavaError(() => parse(nullMaker), "NullPointerException");

  const nullMakerMissingOperand = context([21], {
    toOffset: 2,
    localVariableMaker: null,
  });
  assertJavaError(
    () => parse(nullMakerMissingOperand),
    "ArrayIndexOutOfBoundsException",
  );

  const invalidRecoveryCast = context([26]);
  invalidRecoveryCast.statements.add(
    new ExpressionStatement(
      new PreOperatorExpression(
        100,
        "++",
        new LocalVariableReferenceExpression(
          100,
          PrimitiveType.TYPE_INT,
          "count",
        ),
      ),
    ),
  );
  assertJavaError(() => parse(invalidRecoveryCast), "ClassCastException");
  assert.equal(invalidRecoveryCast.statements.size(), 1);
  assert.equal(invalidRecoveryCast.stack.isEmpty(), true);

  const nullRecoveryExpression = context([26]);
  nullRecoveryExpression.statements.add(new ExpressionStatement(null));
  assertJavaError(() => parse(nullRecoveryExpression), "NullPointerException");
  assert.equal(nullRecoveryExpression.statements.size(), 1);
  assert.equal(nullRecoveryExpression.stack.isEmpty(), true);

  const nullRecoveryStatement = context([26]);
  nullRecoveryStatement.statements.add(
    null as unknown as ExpressionStatement,
  );
  assertJavaError(() => parse(nullRecoveryStatement), "NullPointerException");
  assert.equal(nullRecoveryStatement.statements.size(), 1);
  assert.equal(nullRecoveryStatement.stack.isEmpty(), true);

  const arrayUnderflow = context([46]);
  const onlyIndex = new IntegerConstantExpression(1, PrimitiveType.TYPE_INT, 0);
  arrayUnderflow.stack.push(onlyIndex);
  assertJavaError(() => parse(arrayUnderflow), "ArrayIndexOutOfBoundsException");
  assert.equal(arrayUnderflow.stack.size(), -1);
});
