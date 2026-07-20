import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeBootstrapMethods } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeBootstrapMethods.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantDouble } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantLong.ts";
import { ConstantString } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantString.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { TypeReferenceDotClassExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { ByteCodeParser } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeParser.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";

class WrongIntegerConstant extends Constant {
  public constructor() {
    super(Constant.CONSTANT_Integer);
  }
}

interface ExecutableOptions {
  readonly returnedType?: Type | null;
  readonly typeBounds?: Map<string | null, BaseType | null> | null;
  readonly flags?: number;
}

function executableStub(
  options: ExecutableOptions = {},
): ClassFileConstructorOrMethodDeclaration {
  return {
    getFlags: () => options.flags ?? 0,
    getReturnedType: () => options.returnedType ?? null,
    getBindings: () => null,
    getTypeBounds: () => options.typeBounds ?? null,
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

interface ParseOptions {
  readonly constants?: Array<Constant | null> | null;
  readonly majorVersion?: number;
  readonly methodFlags?: number;
  readonly classAttributes?: Map<string | null, object | null> | null;
  readonly executable?: ClassFileConstructorOrMethodDeclaration;
  readonly typeMaker?: TypeMaker;
  readonly localVariableMaker?: LocalVariableMaker;
  readonly bodyDeclaration?: ClassFileBodyDeclaration;
  readonly lineNumbers?: number[] | null;
  readonly fromOffset?: number;
  readonly toOffset?: number;
  readonly includeCodeAttribute?: boolean;
  readonly codeBytes?: Uint8Array | null;
}

interface ParseResult {
  readonly parser: ByteCodeParser;
  readonly stack: DefaultStack<Expression>;
  readonly statements: Statements;
  readonly typeMaker: TypeMaker;
  readonly localVariableMaker: LocalVariableMaker;
  readonly bodyDeclaration: ClassFileBodyDeclaration;
  readonly executable: ClassFileConstructorOrMethodDeclaration;
  readonly bootstrapMethods: AttributeBootstrapMethods | null;
  readonly basicBlock: BasicBlock;
}

function parse(code: number[], options: ParseOptions = {}): ParseResult {
  const typeMaker = options.typeMaker ?? new TypeMaker(new MemoryLoader());
  const localVariableMaker =
    options.localVariableMaker ?? ({} as LocalVariableMaker);
  const bodyDeclaration =
    options.bodyDeclaration ?? ({} as ClassFileBodyDeclaration);
  const executable = options.executable ?? executableStub();
  const bootstrapMethods = new AttributeBootstrapMethods(null);
  const classAttributes =
    options.classAttributes === undefined
      ? new Map([["BootstrapMethods", bootstrapMethods]])
      : (options.classAttributes as Map<string | null, never> | null);
  const classFile = new ClassFile(
    options.majorVersion ?? 48,
    0,
    0,
    "sample/Owner",
    "java/lang/Object",
    null,
    null,
    null,
    classAttributes,
  );
  const constantPool = new ConstantPool(options.constants ?? [null]);
  const methodAttributes =
    options.includeCodeAttribute === false
      ? null
      : new Map([
          [
            "Code",
            new AttributeCode(
              32,
              0,
              (options.codeBytes === undefined
                ? Uint8Array.from(code)
                : options.codeBytes) as Uint8Array,
              null,
              null,
            ),
          ],
        ]);
  const method = new Method(
    options.methodFlags ?? 0,
    "sample",
    "()V",
    methodAttributes,
    constantPool,
  );
  const cfg = new ControlFlowGraph(method);
  if (options.lineNumbers !== null) {
    cfg.setOffsetToLineNumbers(
      options.lineNumbers ?? code.map((_, index) => 100 + index),
    );
  }
  const basicBlock = cfg.newBasicBlock(
    BasicBlock.TYPE_STATEMENTS,
    options.fromOffset ?? 0,
    options.toOffset ?? code.length,
  );
  const parser = new ByteCodeParser(
    typeMaker,
    localVariableMaker,
    classFile,
    bodyDeclaration,
    executable,
  );
  const stack = new DefaultStack<Expression>();
  const statements = new Statements();
  parser.parse(basicBlock, statements, stack);
  return {
    parser,
    stack,
    statements,
    typeMaker,
    localVariableMaker,
    bodyDeclaration,
    executable,
    bootstrapMethods:
      options.classAttributes === null ? null : bootstrapMethods,
    basicBlock,
  };
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

function parserState(parser: ByteCodeParser): Record<string, unknown> {
  return parser as unknown as Record<string, unknown>;
}

test("ByteCodeParser construction retains collaborators and selects the source binder by class version", () => {
  const typeBounds = new Map<string | null, BaseType | null>();
  const executable = executableStub({
    returnedType: PrimitiveType.TYPE_LONG,
    typeBounds,
    flags: DeclarationFlag.STATIC,
  });
  const legacy = parse([], { executable, majorVersion: 48 });
  const generic = parse([], { executable, majorVersion: 49 });
  const legacyState = parserState(legacy.parser);
  const genericState = parserState(generic.parser);

  assert.equal(legacyState.genericTypesSupported, false);
  assert.equal(genericState.genericTypesSupported, true);
  assert.equal(
    (legacyState.typeParametersToTypeArgumentsBinder as object).constructor.name,
    "JavaTypeParametersToTypeArgumentsBinder",
  );
  assert.equal(
    (genericState.typeParametersToTypeArgumentsBinder as object).constructor.name,
    "Java5TypeParametersToTypeArgumentsBinder",
  );
  assert.equal(genericState.typeMaker, generic.typeMaker);
  assert.equal(genericState.localVariableMaker, generic.localVariableMaker);
  assert.equal(genericState.bodyDeclaration, generic.bodyDeclaration);
  assert.equal(genericState.typeBounds, typeBounds);
  assert.equal(genericState.returnedType, PrimitiveType.TYPE_LONG);
  assert.equal(genericState.internalTypeName, "sample/Owner");
  assert.equal(genericState.attributeBootstrapMethods, generic.bootstrapMethods);

  assertJavaError(
    () =>
      new ByteCodeParser(
        generic.typeMaker,
        generic.localVariableMaker,
        null as unknown as ClassFile,
        generic.bodyDeclaration,
        generic.executable,
      ),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      new ByteCodeParser(
        generic.typeMaker,
        generic.localVariableMaker,
        new ClassFile(
          49,
          0,
          0,
          "sample/Owner",
          "java/lang/Object",
          null,
          null,
          null,
          null,
        ),
        generic.bodyDeclaration,
        null as unknown as ClassFileConstructorOrMethodDeclaration,
      ),
    "NullPointerException",
  );
});

test("ByteCodeParser decodes NOP and primitive literal opcodes in source order", () => {
  const { stack } = parse([0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 13, 14, 15]);

  assert.equal(stack.size(), 12);
  assert.equal(stack.pop().getDoubleValue(), 1);
  assert.equal(stack.pop().getDoubleValue(), 0);
  assert.equal(stack.pop().getFloatValue(), 2);
  assert.equal(stack.pop().getFloatValue(), 0);
  assert.equal(stack.pop().getLongValue(), 1n);
  assert.equal(stack.pop().getLongValue(), 0n);
  assert.equal(stack.pop().getIntegerValue(), 5);
  assert.equal(stack.pop().getIntegerValue(), 2);
  assert.equal(stack.pop().getIntegerValue(), 1);
  assert.equal(stack.pop().getIntegerValue(), 0);
  assert.equal(stack.pop().getIntegerValue(), -1);
  const nullExpression = stack.pop();
  assert.equal(nullExpression.isNullExpression(), true);
  assert.equal(nullExpression.getType(), ObjectType.TYPE_UNDEFINED_OBJECT);
  assert.equal(nullExpression.getLineNumber(), 101);
});

test("ByteCodeParser preserves signed immediate decoding, opcode line numbers, and synthetic suppression", () => {
  const ordinary = parse([16, 0x80, 16, 0x7f, 17, 0x80, 0, 17, 0x7f, 0xff]);
  assert.equal(ordinary.stack.pop().getIntegerValue(), 32_767);
  assert.equal(ordinary.stack.pop().getIntegerValue(), -32_768);
  assert.equal(ordinary.stack.pop().getIntegerValue(), 127);
  const negativeByte = ordinary.stack.pop();
  assert.equal(negativeByte.getIntegerValue(), -128);
  assert.equal(negativeByte.getLineNumber(), 100);

  const synthetic = parse([16, 1], {
    methodFlags: DeclarationFlag.SYNTHETIC,
    lineNumbers: [],
  });
  assert.equal(synthetic.stack.pop().getLineNumber(), 0);
});

test("ByteCodeParser decodes integer, float, long, double, string, and class constants", () => {
  const constants: Array<Constant | null> = [
    null,
    new ConstantInteger(-129),
    new ConstantFloat(1.5),
    new ConstantLong(123n),
    new ConstantDouble(2.5),
    new ConstantUtf8("hello"),
    new ConstantString(5),
    new ConstantUtf8("java/lang/String"),
    new ConstantClass(7),
    new ConstantUtf8("I"),
    new ConstantClass(9),
  ];
  const { stack } = parse(
    [18, 1, 18, 2, 20, 0, 3, 20, 0, 4, 18, 6, 18, 8, 18, 10],
    { constants },
  );

  const primitiveClass = stack.pop();
  assert.ok(primitiveClass instanceof TypeReferenceDotClassExpression);
  assert.equal(primitiveClass.getTypeDotClass().getDescriptor(), "LI;");
  const stringClass = stack.pop();
  assert.ok(stringClass instanceof TypeReferenceDotClassExpression);
  assert.equal(stringClass.getTypeDotClass(), ObjectType.TYPE_STRING);
  assert.equal(stack.pop().getStringValue(), "hello");
  assert.equal(stack.pop().getDoubleValue(), 2.5);
  assert.equal(stack.pop().getLongValue(), 123n);
  assert.equal(stack.pop().getFloatValue(), 1.5);
  assert.equal(stack.pop().getIntegerValue(), -129);
});

test("ByteCodeParser recognizes Java named extrema and floating special values", () => {
  const values: Array<Constant | null> = [
    null,
    new ConstantFloat(Math.fround(1.401298464324817e-45)),
    new ConstantFloat(Math.fround(3.4028234663852886e38)),
    new ConstantFloat(Number.NEGATIVE_INFINITY),
    new ConstantFloat(Number.POSITIVE_INFINITY),
    new ConstantFloat(Number.NaN),
    new ConstantLong(-(1n << 63n)),
    new ConstantLong((1n << 63n) - 1n),
    new ConstantDouble(Number.MIN_VALUE),
    new ConstantDouble(Number.MAX_VALUE),
    new ConstantDouble(Number.NEGATIVE_INFINITY),
    new ConstantDouble(Number.POSITIVE_INFINITY),
    new ConstantDouble(Number.NaN),
    new ConstantDouble(Math.E),
    new ConstantDouble(Math.PI),
  ];
  const code = values.slice(1).flatMap((_, index) => [18, index + 1]);
  const { stack } = parse(code, { constants: values });
  const expected = [
    ["java/lang/Float", "MIN_VALUE", "F"],
    ["java/lang/Float", "MAX_VALUE", "F"],
    ["java/lang/Float", "NEGATIVE_INFINITY", "F"],
    ["java/lang/Float", "POSITIVE_INFINITY", "F"],
    ["java/lang/Float", "NaN", "F"],
    ["java/lang/Long", "MIN_VALUE", "J"],
    ["java/lang/Long", "MAX_VALUE", "J"],
    ["java/lang/Double", "MIN_VALUE", "D"],
    ["java/lang/Double", "MAX_VALUE", "D"],
    ["java/lang/Double", "NEGATIVE_INFINITY", "D"],
    ["java/lang/Double", "POSITIVE_INFINITY", "D"],
    ["java/lang/Double", "NaN", "D"],
    ["java/lang/Math", "E", "D"],
    ["java/lang/Math", "PI", "D"],
  ];

  const actual = Array.from({ length: expected.length }, () => {
    const expression = stack.pop();
    return [
      expression.getInternalTypeName(),
      expression.getName(),
      expression.getDescriptor(),
    ];
  }).reverse();
  assert.deepEqual(actual, expected);
});

test("ByteCodeParser reads unsigned one-byte and two-byte constant-pool indexes without normalizing order", () => {
  const constants = new Array<Constant | null>(258).fill(null);
  constants[255] = new ConstantInteger(255);
  constants[257] = new ConstantInteger(257);
  const { stack } = parse([18, 255, 19, 1, 1], { constants });

  assert.equal(stack.pop().getIntegerValue(), 257);
  assert.equal(stack.pop().getIntegerValue(), 255);
});

test("ByteCodeParser preserves Java byte, line-table, constant-pool, cast, and null failures", () => {
  assertJavaError(() => parse([16], { toOffset: 2 }), "ArrayIndexOutOfBoundsException");
  assertJavaError(() => parse([17, 0], { toOffset: 3 }), "ArrayIndexOutOfBoundsException");
  assertJavaError(() => parse([18], { toOffset: 2 }), "ArrayIndexOutOfBoundsException");
  assertJavaError(() => parse([0], { lineNumbers: [] }), "ArrayIndexOutOfBoundsException");
  assertJavaError(
    () => parse([18, 2], { constants: [null] }),
    "ArrayIndexOutOfBoundsException",
  );
  assertJavaError(
    () => parse([18, 1], { constants: [null, null] }),
    "NullPointerException",
  );
  assertJavaError(
    () => parse([18, 1], { constants: [null, new WrongIntegerConstant()] }),
    "ClassCastException",
  );
  assertJavaError(
    () => parse([], { includeCodeAttribute: false, toOffset: 1 }),
    "NullPointerException",
  );
  assert.equal(parse([], { codeBytes: null, toOffset: 0 }).stack.size(), 0);
  assertJavaError(
    () => parse([], { codeBytes: null, toOffset: 1 }),
    "NullPointerException",
  );

  const { parser, stack, statements } = parse([]);
  assertJavaError(
    () =>
      parser.parse(
        null as unknown as BasicBlock,
        statements,
        stack,
      ),
    "NullPointerException",
  );

  const nop = parse([0]);
  assert.doesNotThrow(() =>
    nop.parser.parse(
      nop.basicBlock,
      nop.statements,
      null as unknown as DefaultStack<Expression>,
    ),
  );
  const literal = parse([1]);
  assertJavaError(
    () =>
      literal.parser.parse(
        literal.basicBlock,
        literal.statements,
        null as unknown as DefaultStack<Expression>,
      ),
    "NullPointerException",
  );

  class TrackingTypeMaker extends TypeMaker {
    public calls = 0;

    public override makeFromDescriptorOrInternalTypeName(
      descriptorOrInternalTypeName: string,
    ): ObjectType {
      this.calls++;
      return super.makeFromDescriptorOrInternalTypeName(
        descriptorOrInternalTypeName,
      );
    }
  }

  const trackingTypeMaker = new TrackingTypeMaker(new MemoryLoader());
  assertJavaError(
    () =>
      parse([18, 2], {
        constants: [null, new ConstantUtf8(null), new ConstantClass(1)],
        typeMaker: trackingTypeMaker,
      }),
    "NullPointerException",
  );
  assert.equal(trackingTypeMaker.calls, 1);
});
