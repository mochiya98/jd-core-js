import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeBootstrapMethods } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeBootstrapMethods.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { BootstrapMethod } from "../../src/org/jd/core/v1/model/classfile/attribute/BootstrapMethod.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";
import { ConstantMethodHandle } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMethodHandle.ts";
import { ConstantMethodType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMethodType.ts";
import { ConstantNameAndType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantNameAndType.ts";
import { ConstantString } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantString.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { ConstructorReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { LambdaIdentifiersExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LambdaIdentifiersExpression.ts";
import { MethodReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodReferenceExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { LambdaExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LambdaExpressionStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileMethodInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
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

interface Environment {
  readonly parser: ByteCodeParser;
  readonly block: BasicBlock;
  readonly statements: Statements;
  readonly stack: DefaultStack<Expression>;
  readonly typeMaker: TypeMaker;
  readonly classFile: ClassFile;
}

function environment(
  code: readonly number[],
  constants: ConstantPool | null,
  bootstrapMethods: readonly BootstrapMethod[] = [],
  bodyDeclaration?: ClassFileBodyDeclaration,
  toOffset = code.length,
): Environment {
  const typeMaker = new TypeMaker(new MemoryLoader());
  const attributes = new Map([
    [
      "BootstrapMethods",
      new AttributeBootstrapMethods(Array.from(bootstrapMethods)),
    ],
  ]);
  const classFile = new ClassFile(
    53,
    0,
    0,
    "sample/Owner",
    "java/lang/Object",
    null,
    null,
    null,
    attributes,
  );
  const body = bodyDeclaration ?? new ClassFileBodyDeclaration(
    classFile,
    null,
    new Map<string, BaseType>(),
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
  const block = cfg.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, toOffset);
  return {
    parser: new ByteCodeParser(
      typeMaker,
      null as unknown as LocalVariableMaker,
      classFile,
      body,
      executableStub(),
    ),
    block,
    statements: new Statements(),
    stack: new DefaultStack<Expression>(),
    typeMaker,
    classFile,
  };
}

function invokedynamicConstants(
  indyName: string,
  indyDescriptor: string,
  targetOwner: string,
  targetName: string,
  targetDescriptor: string,
  methodTypeDescriptor: string,
): ConstantPool {
  return new ConstantPool([
    null,
    new ConstantMemberRef(0, 2),
    new ConstantNameAndType(3, 4),
    new ConstantUtf8(indyName),
    new ConstantUtf8(indyDescriptor),
    new ConstantMethodType(6),
    new ConstantUtf8(methodTypeDescriptor),
    new ConstantMethodHandle(6, 8),
    new ConstantMemberRef(9, 10),
    new ConstantClass(11),
    new ConstantNameAndType(12, 13),
    new ConstantUtf8(targetOwner),
    new ConstantUtf8(targetName),
    new ConstantUtf8(targetDescriptor),
  ]);
}

function parse(current: Environment): void {
  current.parser.parse(current.block, current.statements, current.stack);
}

test("ByteCodeParser preserves the upstream Java 9 recipe parameter-index behavior", () => {
  const constants = new ConstantPool([
    null,
    new ConstantMemberRef(0, 2),
    new ConstantNameAndType(3, 4),
    new ConstantUtf8("makeConcatWithConstants"),
    new ConstantUtf8("(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;"),
    new ConstantString(6),
    new ConstantUtf8("\u0001-\u0001"),
  ]);
  const current = environment(
    [186, 0, 1, 0, 0],
    constants,
    [new BootstrapMethod(0, [5])],
  );
  const first = new StringConstantExpression("first");
  const second = new StringConstantExpression("second");
  current.stack.push(first);
  current.stack.push(second);

  parse(current);

  assert.equal(current.stack.size(), 1);
  assert.equal(current.statements.size(), 0);
  const outer = current.stack.pop();
  assert.ok(outer instanceof BinaryOperatorExpression);
  assert.equal(outer.getRightExpression(), first);
  assert.notEqual(outer.getRightExpression(), second);
  const left = outer.getLeftExpression();
  assert.ok(left instanceof BinaryOperatorExpression);
  assert.equal(left.getLeftExpression(), first);
  assert.equal(left.getRightExpression().getStringValue(), "-");
});

test("ByteCodeParser preserves an empty concat recipe with no parameters", () => {
  const constants = new ConstantPool([
    null,
    new ConstantMemberRef(0, 2),
    new ConstantNameAndType(3, 4),
    new ConstantUtf8("makeConcatWithConstants"),
    new ConstantUtf8("()Ljava/lang/String;"),
    new ConstantString(6),
    new ConstantUtf8(""),
  ]);
  const current = environment(
    [186, 0, 1, 0, 0],
    constants,
    [new BootstrapMethod(0, [5])],
  );

  parse(current);

  assert.equal(current.stack.pop(), StringConstantExpression.EMPTY_STRING);
});

test("ByteCodeParser delegates makeConcat without consuming bootstrap arguments", () => {
  const constants = new ConstantPool([
    null,
    new ConstantMemberRef(0, 2),
    new ConstantNameAndType(3, 4),
    new ConstantUtf8("makeConcat"),
    new ConstantUtf8("(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;"),
  ]);
  const current = environment(
    [186, 0, 1, 0, 0],
    constants,
    [new BootstrapMethod(0, null)],
  );
  const first = new StringConstantExpression("first");
  const second = new StringConstantExpression("second");
  current.stack.push(first);
  current.stack.push(second);

  parse(current);

  const expression = current.stack.pop();
  assert.ok(expression instanceof BinaryOperatorExpression);
  assert.equal(expression.getLeftExpression(), first);
  assert.equal(expression.getRightExpression(), second);
});

test("ByteCodeParser preserves invokedynamic bootstrap and method-reference failure mutation", () => {
  const missingArguments = environment(
    [186, 0, 1, 0, 0],
    invokedynamicConstants(
      "get",
      "(Ljava/lang/String;)Ljava/util/function/Supplier;",
      "java/lang/String",
      "toString",
      "()Ljava/lang/String;",
      "()Ljava/lang/String;",
    ),
    [new BootstrapMethod(0, [])],
  );
  missingArguments.stack.push(new StringConstantExpression("receiver"));
  assert.throws(
    () => parse(missingArguments),
    (error: unknown) =>
      error instanceof Error && error.name === "ArrayIndexOutOfBoundsException",
  );
  assert.equal(missingArguments.stack.size(), 0);

  const multipleCapturedParameters = environment(
    [186, 0, 1, 0, 0],
    invokedynamicConstants(
      "apply",
      "(Ljava/lang/String;Ljava/lang/String;)Ljava/util/function/BiFunction;",
      "java/lang/String",
      "concat",
      "(Ljava/lang/String;)Ljava/lang/String;",
      "(Ljava/lang/String;)Ljava/lang/String;",
    ),
    [new BootstrapMethod(0, [5, 7])],
  );
  multipleCapturedParameters.stack.push(new StringConstantExpression("first"));
  multipleCapturedParameters.stack.push(new StringConstantExpression("second"));
  assert.throws(
    () => parse(multipleCapturedParameters),
    (error: unknown) =>
      error instanceof Error && error.name === "ClassCastException",
  );
  assert.equal(multipleCapturedParameters.stack.size(), 0);
});

test("ByteCodeParser creates static, instance, and constructor references from bootstrap method handles", () => {
  const staticReference = environment(
    [186, 0, 1, 0, 0],
    invokedynamicConstants(
      "apply",
      "()Ljava/util/function/Function;",
      "java/lang/String",
      "valueOf",
      "(I)Ljava/lang/String;",
      "(I)Ljava/lang/String;",
    ),
    [new BootstrapMethod(0, [5, 7])],
  );
  parse(staticReference);
  const staticExpression = staticReference.stack.pop();
  assert.ok(staticExpression instanceof MethodReferenceExpression);
  assert.ok(staticExpression.getExpression() instanceof ObjectTypeReferenceExpression);
  assert.equal(staticExpression.getInternalTypeName(), "java/lang/String");
  assert.equal(staticExpression.getName(), "valueOf");

  const receiver = new StringConstantExpression("receiver");
  const instanceReference = environment(
    [186, 0, 1, 0, 0],
    invokedynamicConstants(
      "get",
      "(Ljava/lang/String;)Ljava/util/function/Supplier;",
      "java/lang/String",
      "toString",
      "()Ljava/lang/String;",
      "()Ljava/lang/String;",
    ),
    [new BootstrapMethod(0, [5, 7])],
  );
  instanceReference.stack.push(receiver);
  parse(instanceReference);
  const instanceExpression = instanceReference.stack.pop();
  assert.ok(instanceExpression instanceof MethodReferenceExpression);
  assert.equal(instanceExpression.getExpression(), receiver);

  const constructorReference = environment(
    [186, 0, 1, 0, 0],
    invokedynamicConstants(
      "get",
      "()Ljava/util/function/Supplier;",
      "java/lang/String",
      "<init>",
      "()V",
      "()Ljava/lang/String;",
    ),
    [new BootstrapMethod(0, [5, 7])],
  );
  parse(constructorReference);
  const constructorExpression = constructorReference.stack.pop();
  assert.ok(constructorExpression instanceof ConstructorReferenceExpression);
  assert.equal(constructorExpression.getObjectType().getInternalName(), "java/lang/String");
  assert.equal(constructorExpression.getDescriptor(), "()V");
});

test("ByteCodeParser reconstructs synthetic private lambdas, renames captured locals, and collapses one-expression bodies", () => {
  const typeMaker = new TypeMaker(new MemoryLoader());
  const classFile = new ClassFile(
    53,
    0,
    0,
    "sample/Owner",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const body = new ClassFileBodyDeclaration(
    classFile,
    null,
    new Map<string, BaseType>(),
    null,
  );
  const syntheticMethod = new Method(
    DeclarationFlag.PRIVATE | DeclarationFlag.SYNTHETIC,
    "lambda$sample$0",
    "(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;",
    null,
    new ConstantPool([null]),
  );
  const declaration = new ClassFileMethodDeclaration(
    body,
    classFile,
    syntheticMethod,
    "lambda$sample$0",
    ObjectType.TYPE_STRING,
    null,
    null,
    new Map<string, BaseType>(),
  );
  declaration.setFormalParameters(
    new FormalParameters(
      new FormalParameter(ObjectType.TYPE_STRING, "captured"),
      new FormalParameter(ObjectType.TYPE_STRING, "item"),
    ),
  );
  const bodyVariable = new ObjectLocalVariable(
    typeMaker,
    0,
    0,
    ObjectType.TYPE_STRING,
    "captured",
  );
  const bodyReference = new ClassFileLocalVariableReferenceExpression(
    22,
    0,
    bodyVariable,
  );
  declaration.setStatements(
    new Statements(new ReturnExpressionStatement(bodyReference)),
  );
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorOrMethodDeclaration | null>([
      declaration,
    ]),
  );

  const current = environment(
    [186, 0, 1, 0, 0],
    invokedynamicConstants(
      "apply",
      "(Ljava/lang/String;)Ljava/util/function/Function;",
      "sample/Owner",
      "lambda$sample$0",
      "(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;",
      "(Ljava/lang/String;)Ljava/lang/String;",
    ),
    [new BootstrapMethod(0, [5, 7])],
    body,
  );
  const captureVariable = new ObjectLocalVariable(
    current.typeMaker,
    1,
    0,
    ObjectType.TYPE_STRING,
    "outer",
  );
  current.stack.push(
    new ClassFileLocalVariableReferenceExpression(71, 0, captureVariable),
  );

  parse(current);

  const lambda = current.stack.pop();
  assert.ok(lambda instanceof LambdaIdentifiersExpression);
  assert.deepEqual(lambda.getParameterNames(), ["item"]);
  assert.equal(bodyVariable.getName(), "outer");
  const lambdaBody = lambda.getStatements();
  assert.ok(lambdaBody instanceof LambdaExpressionStatement);
  assert.equal(lambdaBody.getExpression(), bodyReference);
});

test("ByteCodeParser removes the getClass prelude before later null failures", () => {
  const constants = invokedynamicConstants(
    "get",
    "()Ljava/util/function/Supplier;",
    "java/lang/String",
    "valueOf",
    "(I)Ljava/lang/String;",
    "(I)Ljava/lang/String;",
  );
  const nullStack = environment(
    [186, 0, 1, 0, 0],
    constants,
    [new BootstrapMethod(0, [5, 7])],
  );
  nullStack.statements.add(
    new ExpressionStatement(
      new ClassFileMethodInvocationExpression(
        70,
        null,
        ObjectType.TYPE_CLASS,
        new ObjectTypeReferenceExpression(70, ObjectType.TYPE_OBJECT),
        "java/lang/Object",
        "getClass",
        "()Ljava/lang/Class;",
        null,
        null,
      ),
    ),
  );

  assert.throws(
    () => nullStack.parser.parse(
      nullStack.block,
      nullStack.statements,
      null as unknown as DefaultStack<Expression>,
    ),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(nullStack.statements.size(), 0);

  const nullConstants = environment(
    [186, 0, 1, 0, 0],
    null,
    [new BootstrapMethod(0, [5, 7])],
  );
  nullConstants.statements.add(
    new ExpressionStatement(
      new ClassFileMethodInvocationExpression(
        70,
        null,
        ObjectType.TYPE_CLASS,
        new ObjectTypeReferenceExpression(70, ObjectType.TYPE_OBJECT),
        "java/lang/Object",
        "getClass",
        "()Ljava/lang/Class;",
        null,
        null,
      ),
    ),
  );

  assert.throws(
    () => parse(nullConstants),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(nullConstants.statements.size(), 0);
});

test("ByteCodeParser removes the compiler getClass prelude before invokedynamic", () => {
  const current = environment(
    [186, 0, 1, 0, 0],
    invokedynamicConstants(
      "get",
      "()Ljava/util/function/Supplier;",
      "java/lang/String",
      "valueOf",
      "(I)Ljava/lang/String;",
      "(I)Ljava/lang/String;",
    ),
    [new BootstrapMethod(0, [5, 7])],
  );
  current.statements.add(
    new ExpressionStatement(
      new ClassFileMethodInvocationExpression(
        70,
        null,
        ObjectType.TYPE_CLASS,
        new ObjectTypeReferenceExpression(70, ObjectType.TYPE_OBJECT),
        "java/lang/Object",
        "getClass",
        "()Ljava/lang/Class;",
        null,
        null,
      ),
    ),
  );

  parse(current);

  assert.equal(current.statements.size(), 0);
  assert.equal(current.stack.size(), 1);
});

function helperBlock(
  code: readonly number[],
  constants: ConstantPool,
  toOffset = code.length,
): BasicBlock {
  const method = new Method(
    0,
    "helper",
    "()V",
    new Map([
      ["Code", new AttributeCode(1, 1, Uint8Array.from(code), null, null)],
    ]),
    constants,
  );
  return new ControlFlowGraph(method).newBasicBlock(
    BasicBlock.TYPE_STATEMENTS,
    0,
    toOffset,
  );
}

test("ByteCodeParser recognizes assertion guards and exception-local storage forms", () => {
  const assertionConstants = new ConstantPool([
    null,
    new ConstantUtf8("sample/Owner"),
    new ConstantClass(1),
    new ConstantUtf8("$assertionsDisabled"),
    new ConstantUtf8("Z"),
    new ConstantNameAndType(3, 4),
    new ConstantMemberRef(2, 5),
  ]);
  const assertionBlock = helperBlock([178, 0, 6], assertionConstants);
  assert.equal(
    ByteCodeParser.isAssertCondition("sample/Owner", assertionBlock),
    true,
  );
  assert.equal(
    ByteCodeParser.isAssertCondition("sample/Other", assertionBlock),
    false,
  );
  assert.equal(
    ByteCodeParser.isAssertCondition(
      "sample/Owner",
      helperBlock([177], new ConstantPool([null])),
    ),
    false,
  );

  const nullNameConstants = new ConstantPool([
    null,
    new ConstantUtf8("sample/Owner"),
    new ConstantClass(1),
    new ConstantUtf8(null),
    new ConstantUtf8("Z"),
    new ConstantNameAndType(3, 4),
    new ConstantMemberRef(2, 5),
  ]);
  const nullDescriptorConstants = new ConstantPool([
    null,
    new ConstantUtf8("sample/Owner"),
    new ConstantClass(1),
    new ConstantUtf8("$assertionsDisabled"),
    new ConstantUtf8(null),
    new ConstantNameAndType(3, 4),
    new ConstantMemberRef(2, 5),
  ]);
  const nullOwnerConstants = new ConstantPool([
    null,
    new ConstantUtf8(null),
    new ConstantClass(1),
    new ConstantUtf8("$assertionsDisabled"),
    new ConstantUtf8("Z"),
    new ConstantNameAndType(3, 4),
    new ConstantMemberRef(2, 5),
  ]);
  assert.equal(
    ByteCodeParser.isAssertCondition("sample/Owner", helperBlock([178, 0, 6], nullNameConstants)),
    false,
  );
  assert.equal(
    ByteCodeParser.isAssertCondition("sample/Owner", helperBlock([178, 0, 6], nullDescriptorConstants)),
    false,
  );
  assert.equal(
    ByteCodeParser.isAssertCondition("sample/Owner", helperBlock([178, 0, 6], nullOwnerConstants)),
    false,
  );

  assert.equal(
    ByteCodeParser.getExceptionLocalVariableIndex(
      helperBlock([58, 255], new ConstantPool([null])),
    ),
    255,
  );
  assert.equal(
    ByteCodeParser.getExceptionLocalVariableIndex(
      helperBlock([77], new ConstantPool([null])),
    ),
    2,
  );
  assert.equal(
    ByteCodeParser.getExceptionLocalVariableIndex(
      helperBlock([87], new ConstantPool([null])),
    ),
    -1,
  );
  assert.equal(
    ByteCodeParser.getExceptionLocalVariableIndex(
      helperBlock([], new ConstantPool([null]), 0),
    ),
    -1,
  );
});
