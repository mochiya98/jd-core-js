import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantNameAndType.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import { SuperExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/SuperExpression.ts";
import { InstanceOfExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/InstanceOfExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LengthExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LengthExpression.ts";
import { NewArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewArray.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { TypeReferenceDotClassExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ThrowStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ThrowStatement.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileMethodInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileNewExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileNewExpression.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import { ClassFileMonitorEnterStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileMonitorEnterStatement.ts";
import { ClassFileMonitorExitStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileMonitorExitStatement.ts";
import { ByteCodeParser } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeParser.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";

function executableStub(): ClassFileConstructorOrMethodDeclaration {
  return {
    getFlags: () => 0,
    getReturnedType: () => null,
    getBindings: () => null,
    getTypeBounds: () => new Map<string, BaseType>(),
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

function bodyStub(): ClassFileBodyDeclaration {
  return {
    getFieldDeclarations: () => null,
    getMethodDeclarations: () => null,
    getInnerTypeDeclaration: () => null,
  } as unknown as ClassFileBodyDeclaration;
}

function localVariableMakerStub(): LocalVariableMaker {
  return {
    containsName: () => false,
  } as unknown as LocalVariableMaker;
}

function memberConstants(
  owner: string,
  name: string,
  descriptor: string,
): ConstantPool {
  return new ConstantPool([
    null,
    new ConstantUtf8(owner),
    new ConstantClass(1),
    new ConstantUtf8(name),
    new ConstantUtf8(descriptor),
    new ConstantNameAndType(3, 4),
    new ConstantMemberRef(2, 5),
  ]);
}

function classConstants(name: string): ConstantPool {
  return new ConstantPool([null, new ConstantUtf8(name), new ConstantClass(1)]);
}

interface ParseOptions {
  readonly initial?: (typeMaker: TypeMaker) => readonly Expression[];
  readonly localVariableMaker?: LocalVariableMaker;
  readonly toOffset?: number;
  readonly inverseCondition?: boolean;
  readonly bodyDeclaration?: ClassFileBodyDeclaration;
  readonly initialStatements?: readonly ExpressionStatement[];
}

interface ParseResult {
  readonly stack: DefaultStack<Expression>;
  readonly statements: Statements;
  readonly typeMaker: TypeMaker;
}

function parse(
  code: readonly number[],
  constants: ConstantPool,
  options: ParseOptions = {},
): ParseResult {
  const typeMaker = new TypeMaker(new MemoryLoader());
  const classFile = new ClassFile(
    49,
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
      ["Code", new AttributeCode(16, 16, Uint8Array.from(code), null, null)],
    ]),
    constants,
  );
  const cfg = new ControlFlowGraph(method);
  cfg.setOffsetToLineNumbers(Array.from({ length: code.length }, () => 71));
  const block = cfg.newBasicBlock(
    BasicBlock.TYPE_STATEMENTS,
    0,
    options.toOffset ?? code.length,
  );
  block.setInverseCondition(options.inverseCondition ?? false);
  const parser = new ByteCodeParser(
    typeMaker,
    options.localVariableMaker ?? localVariableMakerStub(),
    classFile,
    options.bodyDeclaration ?? bodyStub(),
    executableStub(),
  );
  const stack = new DefaultStack<Expression>();
  for (const expression of options.initial?.(typeMaker) ?? []) {
    stack.push(expression);
  }
  const statements = new Statements();
  for (const statement of options.initialStatements ?? []) {
    statements.add(statement);
  }
  parser.parse(block, statements, stack);
  return { stack, statements, typeMaker };
}

function integer(value: number, lineNumber = 1): IntegerConstantExpression {
  return new IntegerConstantExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    value,
  );
}

function assignment(statements: Statements): BinaryOperatorExpression {
  const statement = statements.getFirst();
  assert.ok(statement instanceof ExpressionStatement);
  const expression = statement.getExpression();
  assert.ok(expression instanceof BinaryOperatorExpression);
  return expression;
}

test("ByteCodeParser normalizes wrapper TYPE fields and preserves ordinary field references", () => {
  const primitive = parse(
    [178, 0, 6],
    memberConstants("java/lang/Integer", "TYPE", "Ljava/lang/Class;"),
  ).stack.pop();
  assert.ok(primitive instanceof TypeReferenceDotClassExpression);
  assert.equal(primitive.getTypeDotClass(), PrimitiveType.TYPE_INT);

  const instance = new ThisExpression(9, ObjectType.TYPE_OBJECT);
  const getField = parse(
    [180, 0, 6],
    memberConstants("java/lang/Object", "value", "I"),
    { initial: () => [instance] },
  ).stack.pop();
  assert.ok(getField instanceof FieldReferenceExpression);
  assert.equal(getField.getExpression(), instance);
  assert.equal(getField.getName(), "value");
  assert.equal(getField.getDescriptor(), "I");
});

test("ByteCodeParser emits PUTSTATIC and PUTFIELD assignments after Java-order stack pops", () => {
  const staticValue = integer(4);
  const staticResult = parse(
    [179, 0, 6],
    memberConstants("sample/Owner", "count", "I"),
    { initial: () => [staticValue] },
  );
  const staticAssignment = assignment(staticResult.statements);
  assert.equal(staticAssignment.getRightExpression(), staticValue);
  assert.ok(staticAssignment.getLeftExpression() instanceof FieldReferenceExpression);
  assert.equal(staticResult.stack.size(), 0);

  const instance = new ThisExpression(2, ObjectType.TYPE_OBJECT);
  const fieldValue = integer(5);
  const fieldResult = parse(
    [181, 0, 6],
    memberConstants("java/lang/Object", "count", "I"),
    { initial: () => [instance, fieldValue] },
  );
  const fieldAssignment = assignment(fieldResult.statements);
  const field = fieldAssignment.getLeftExpression();
  assert.ok(field instanceof FieldReferenceExpression);
  assert.equal(field.getExpression(), instance);
  assert.equal(fieldAssignment.getRightExpression(), fieldValue);
  assert.equal(fieldResult.stack.size(), 0);
});

test("ByteCodeParser recovers field pre/post arithmetic operators with Java stack identity", () => {
  const constants = memberConstants("sample/Owner", "count", "I");

  const prefix = parse([179, 0, 6], constants, {
    initial: (typeMaker) => {
      const ownerType = typeMaker.makeFromInternalTypeName("sample/Owner");
      const field = new FieldReferenceExpression(
        71,
        PrimitiveType.TYPE_INT,
        new ObjectTypeReferenceExpression(71, ownerType),
        "sample/Owner",
        "count",
        "I",
      );
      return [
        new BinaryOperatorExpression(
          71,
          PrimitiveType.TYPE_INT,
          field,
          "+",
          integer(1),
          6,
        ),
      ];
    },
  });
  const prefixStatement = prefix.statements.getFirst();
  assert.ok(prefixStatement instanceof ExpressionStatement);
  const prefixExpression = prefixStatement.getExpression();
  assert.ok(prefixExpression instanceof PreOperatorExpression);
  assert.equal(prefixExpression.getOperator(), "++");

  let value: BinaryOperatorExpression | null = null;
  const postfix = parse([179, 0, 6], constants, {
    initial: (typeMaker) => {
      const ownerType = typeMaker.makeFromInternalTypeName("sample/Owner");
      const duplicate = new FieldReferenceExpression(
        71,
        PrimitiveType.TYPE_INT,
        new ObjectTypeReferenceExpression(71, ownerType),
        "sample/Owner",
        "count",
        "I",
      );
      const left = new FieldReferenceExpression(
        71,
        PrimitiveType.TYPE_INT,
        new ObjectTypeReferenceExpression(71, ownerType),
        "sample/Owner",
        "count",
        "I",
      );
      value = new BinaryOperatorExpression(
        71,
        PrimitiveType.TYPE_INT,
        left,
        "+",
        integer(1),
        6,
      );
      return [duplicate, value];
    },
  });
  assert.equal(postfix.statements.size(), 0);
  const postfixExpression = postfix.stack.pop();
  assert.ok(postfixExpression instanceof PostOperatorExpression);
  assert.equal(postfixExpression.getOperator(), "++");
  assert.notEqual(postfixExpression, value);
});

test("ByteCodeParser normalizes inherited this field and method receivers to super", () => {
  let fieldGetterCalls = 0;
  const fields = new DefaultList([
    {
      getFieldDeclarators() {
        return {
          accept(visitor: { visitFieldDeclarator(value: unknown): void }) {
            visitor.visitFieldDeclarator({ getName: () => "value" });
          },
        };
      },
    },
  ]);
  const fieldBody = {
    ...bodyStub(),
    getFieldDeclarations() {
      fieldGetterCalls++;
      return fields;
    },
  } as unknown as ClassFileBodyDeclaration;
  const field = parse(
    [180, 0, 6],
    memberConstants("sample/Super", "value", "I"),
    {
      bodyDeclaration: fieldBody,
      initial: (typeMaker) => [
        new ThisExpression(
          9,
          typeMaker.makeFromInternalTypeName("sample/Owner"),
        ),
      ],
    },
  ).stack.pop();
  assert.ok(field instanceof FieldReferenceExpression);
  assert.ok(field.getExpression() instanceof SuperExpression);
  assert.equal(fieldGetterCalls, 2);

  let methodGetterCalls = 0;
  const methods = new DefaultList([
    {
      accept(visitor: { visitMethodDeclaration(value: unknown): void }) {
        visitor.visitMethodDeclaration({
          getName: () => "size",
          getDescriptor: () => "()I",
        });
      },
    },
  ]);
  const methodBody = {
    ...bodyStub(),
    getMethodDeclarations() {
      methodGetterCalls++;
      return methods;
    },
  } as unknown as ClassFileBodyDeclaration;
  const invocation = parse(
    [182, 0, 6],
    memberConstants("sample/Super", "size", "()I"),
    {
      bodyDeclaration: methodBody,
      initial: (typeMaker) => [
        new ThisExpression(
          10,
          typeMaker.makeFromInternalTypeName("sample/Owner"),
        ),
      ],
    },
  ).stack.pop();
  assert.ok(invocation instanceof ClassFileMethodInvocationExpression);
  assert.ok(invocation.getExpression() instanceof SuperExpression);
  assert.equal(methodGetterCalls, 2);
});

test("ByteCodeParser extracts invocation parameters in declaration order and consumes interface padding", () => {
  const first = integer(1);
  const second = integer(2);
  const staticResult = parse(
    [184, 0, 6],
    memberConstants("java/lang/Math", "max", "(II)I"),
    { initial: () => [first, second] },
  );
  const invocation = staticResult.stack.pop();
  assert.ok(invocation instanceof ClassFileMethodInvocationExpression);
  assert.equal(invocation.getName(), "max");
  const parameters = invocation.getParameters();
  assert.ok(parameters instanceof Expressions);
  assert.equal(parameters.get(0), first);
  assert.equal(parameters.get(1), second);

  const voidArgument = integer(3);
  const staticVoid = parse(
    [184, 0, 6],
    memberConstants("sample/Owner", "consume", "(I)V"),
    { initial: () => [voidArgument] },
  );
  assert.equal(staticVoid.stack.size(), 0);
  const voidStatement = staticVoid.statements.getFirst();
  assert.ok(voidStatement instanceof ExpressionStatement);
  const voidInvocation = voidStatement.getExpression();
  assert.ok(voidInvocation instanceof ClassFileMethodInvocationExpression);
  assert.equal(voidInvocation.getParameters(), voidArgument);

  const reusedParameter = integer(4);
  const multiAssignment = new BinaryOperatorExpression(
    71,
    PrimitiveType.TYPE_INT,
    integer(0),
    "=",
    reusedParameter,
    16,
  );
  const reused = parse(
    [184, 0, 6],
    memberConstants("sample/Owner", "identity", "(I)I"),
    {
      initial: () => [reusedParameter],
      initialStatements: [new ExpressionStatement(multiAssignment)],
    },
  );
  const reusedInvocation = reused.stack.pop();
  assert.ok(reusedInvocation instanceof ClassFileMethodInvocationExpression);
  assert.equal(reusedInvocation.getParameters(), multiAssignment);
  assert.equal(reused.statements.size(), 0);

  const receiver = new ThisExpression(8, ObjectType.TYPE_STRING);
  const interfaceResult = parse(
    [185, 0, 6, 1, 0],
    memberConstants("java/lang/CharSequence", "length", "()I"),
    { initial: () => [receiver] },
  );
  const interfaceInvocation = interfaceResult.stack.pop();
  assert.ok(interfaceInvocation instanceof ClassFileMethodInvocationExpression);
  assert.equal(interfaceInvocation.getExpression(), receiver);
  assert.equal(interfaceInvocation.getName(), "length");

  const builder = new ThisExpression(
    11,
    new ObjectType(
      "java/lang/StringBuilder",
      "java.lang.StringBuilder",
      "StringBuilder",
    ),
  );
  const toString = parse(
    [182, 0, 6],
    memberConstants(
      "java/lang/StringBuilder",
      "toString",
      "()Ljava/lang/String;",
    ),
    { initial: () => [builder] },
  ).stack.pop();
  assert.ok(toString instanceof ClassFileMethodInvocationExpression);
  assert.equal(toString.getExpression(), builder);
  assert.equal(toString.getInternalTypeName(), "java/lang/StringBuilder");
});

test("ByteCodeParser updates duplicated NEW expressions through invokespecial constructors", () => {
  const result = parse(
    [187, 0, 2, 89, 183, 0, 6],
    memberConstants("java/lang/StringBuilder", "<init>", "()V"),
  );
  assert.equal(result.statements.size(), 0);
  assert.equal(result.stack.size(), 1);
  const expression = result.stack.pop();
  assert.ok(expression instanceof ClassFileNewExpression);
  assert.equal(expression.getType().getDescriptor(), "Ljava/lang/StringBuilder;");
  assert.equal(expression.getDescriptor(), "()V");
});

test("ByteCodeParser creates primitive, reference, and multidimensional arrays in source dimension order", () => {
  const primitive = parse([188, 10], new ConstantPool([null]), {
    initial: () => [integer(3)],
  }).stack.pop();
  assert.ok(primitive instanceof NewArray);
  assert.equal(primitive.getType().getDescriptor(), "[I");

  const reference = parse([189, 0, 2], classConstants("java/lang/String"), {
    initial: () => [integer(4)],
  }).stack.pop();
  assert.ok(reference instanceof NewArray);
  assert.equal(reference.getType().getDescriptor(), "[Ljava/lang/String;");

  const firstDimension = integer(2);
  const secondDimension = integer(5);
  const multi = parse([197, 0, 2, 2], classConstants("[[I"), {
    initial: () => [firstDimension, secondDimension],
  }).stack.pop();
  assert.ok(multi instanceof NewArray);
  const dimensions = multi.getDimensionExpressionList();
  assert.ok(dimensions instanceof Expressions);
  assert.equal(dimensions.get(0), firstDimension);
  assert.equal(dimensions.get(1), secondDimension);
});

test("ByteCodeParser emits length, throw, cast, instanceof, and monitor models with original operands", () => {
  const array = new ThisExpression(3, PrimitiveType.TYPE_INT.createType(1));
  const length = parse([190], new ConstantPool([null]), {
    initial: () => [array],
  }).stack.pop();
  assert.ok(length instanceof LengthExpression);
  assert.equal(length.getExpression(), array);

  const throwable = new ThisExpression(4, ObjectType.TYPE_THROWABLE);
  const thrown = parse([191], new ConstantPool([null]), {
    initial: () => [throwable],
  }).statements.getFirst();
  assert.ok(thrown instanceof ThrowStatement);
  assert.equal(thrown.getExpression(), throwable);

  const source = new ThisExpression(12, ObjectType.TYPE_OBJECT);
  const cast = parse([192, 0, 2], classConstants("java/lang/String"), {
    initial: () => [source],
  }).stack.pop();
  assert.ok(cast instanceof CastExpression);
  assert.equal(cast.getExpression(), source);
  assert.equal(cast.getType().getDescriptor(), "Ljava/lang/String;");
  assert.equal(cast.getLineNumber(), 12);

  const alreadyAssignable = new ThisExpression(15, ObjectType.TYPE_STRING);
  const suppressed = parse(
    [192, 0, 2],
    classConstants("java/lang/Object"),
    { initial: () => [alreadyAssignable] },
  ).stack.pop();
  assert.equal(suppressed, alreadyAssignable);

  const nestedSource = new ThisExpression(16, ObjectType.TYPE_OBJECT);
  const existingCast = new CastExpression(
    16,
    ObjectType.TYPE_OBJECT,
    nestedSource,
  );
  const mutatedCast = parse(
    [192, 0, 2],
    classConstants("java/lang/String"),
    { initial: () => [existingCast] },
  ).stack.pop();
  assert.equal(mutatedCast, existingCast);
  assert.equal(existingCast.getType().getDescriptor(), "Ljava/lang/String;");

  const tested = new ThisExpression(13, ObjectType.TYPE_OBJECT);
  const instanceOf = parse([193, 0, 2], classConstants("java/lang/String"), {
    initial: () => [tested],
  }).stack.pop();
  assert.ok(instanceOf instanceof InstanceOfExpression);
  assert.equal(instanceOf.getExpression(), tested);
  assert.equal(instanceOf.getInstanceOfType().getDescriptor(), "Ljava/lang/String;");

  const monitor = new ThisExpression(14, ObjectType.TYPE_OBJECT);
  const monitorResult = parse([194, 195], new ConstantPool([null]), {
    initial: () => [monitor, monitor],
  });
  const enter = monitorResult.statements.get(0);
  const exit = monitorResult.statements.get(1);
  assert.ok(enter instanceof ClassFileMonitorEnterStatement);
  assert.ok(exit instanceof ClassFileMonitorExitStatement);
  assert.equal(enter.getMonitor(), monitor);
  assert.equal(exit.getMonitor(), monitor);
});

test("ByteCodeParser decodes signed WIDE IINC operands and preserves the local-variable lookup offset", () => {
  const localVariable = new PrimitiveLocalVariable(
    258,
    0,
    PrimitiveType.TYPE_INT,
    "wide",
  );
  const lookups: Array<[number, number]> = [];
  const localVariableMaker = {
    containsName: () => false,
    getLocalVariable(index: number, offset: number) {
      lookups.push([index, offset]);
      return localVariable;
    },
  } as unknown as LocalVariableMaker;
  const result = parse(
    [196, 132, 1, 2, 255, 254],
    new ConstantPool([null]),
    { localVariableMaker },
  );
  assert.deepEqual(lookups, [[258, 5]]);
  const expression = assignment(result.statements);
  assert.equal(expression.getOperator(), "-=");
  assert.equal(expression.getRightExpression().getIntegerValue(), 2);

  lookups.length = 0;
  const load = parse(
    [196, 21, 1, 2],
    new ConstantPool([null]),
    { localVariableMaker },
  ).stack.pop();
  assert.ok(load instanceof ClassFileLocalVariableReferenceExpression);
  assert.deepEqual(lookups, [[258, 7]]);
  assert.equal(load.getLineNumber(), 3);
  assert.equal(load.getOffset(), 71);
});

test("ByteCodeParser creates null conditions with inversion and skips wide branch operands", () => {
  const value = new ThisExpression(21, ObjectType.TYPE_STRING);
  const direct = parse([198, 0, 3, 0], new ConstantPool([null]), {
    initial: () => [value],
    toOffset: 3,
  }).stack.pop();
  assert.ok(direct instanceof BinaryOperatorExpression);
  assert.equal(direct.getOperator(), "==");
  assert.equal(direct.getLeftExpression(), value);
  assert.equal(direct.getRightExpression().isNullExpression(), true);

  const inverse = parse([199, 0, 3, 0], new ConstantPool([null]), {
    initial: () => [value],
    inverseCondition: true,
    toOffset: 3,
  }).stack.pop();
  assert.ok(inverse instanceof BinaryOperatorExpression);
  assert.equal(inverse.getOperator(), "==");

  const preserved = integer(22);
  const stackAdjusted = parse(
    [198, 0, 3, 87],
    new ConstantPool([null]),
    {
      initial: () => [preserved, value],
      toOffset: 3,
    },
  ).stack;
  assert.equal(stackAdjusted.size(), 3);
  const adjustedCondition = stackAdjusted.pop();
  assert.ok(adjustedCondition instanceof BinaryOperatorExpression);
  assert.equal(stackAdjusted.pop(), preserved);
  assert.equal(stackAdjusted.pop(), preserved);

  const jsr = parse([201, 0, 0, 0, 4], new ConstantPool([null]));
  assert.equal(jsr.stack.size(), 1);
  assert.equal(jsr.stack.pop().getType(), PrimitiveType.TYPE_VOID);

  const goto = parse([200, 0, 0, 0, 4], new ConstantPool([null]));
  assert.equal(goto.stack.size(), 0);
  assert.equal(goto.statements.size(), 0);
});
