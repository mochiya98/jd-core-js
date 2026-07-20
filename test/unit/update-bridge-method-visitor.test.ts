import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileMethodInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import { MethodTypes, TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { UpdateBridgeMethodVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateBridgeMethodVisitor.ts";

const emptyLoader: Loader = {
  canLoad: () => false,
  load: () => null,
};

class RecordingTypeMaker extends TypeMaker {
  public readonly calls: string[] = [];
  public result: MethodTypes | null = methodTypes(PrimitiveType.TYPE_INT, null);

  public constructor() {
    super(emptyLoader);
  }

  public override makeMethodTypes(descriptor: string): MethodTypes;
  public override makeMethodTypes(
    internalTypeName: string,
    methodName: string,
    descriptor: string,
  ): MethodTypes;
  public override makeMethodTypes(
    descriptorOrInternalTypeName: string,
    methodName?: string,
    descriptor?: string,
  ): MethodTypes {
    if (methodName === undefined || descriptor === undefined) {
      return super.makeMethodTypes(descriptorOrInternalTypeName);
    }
    this.calls.push(`${descriptorOrInternalTypeName}.${methodName}${descriptor}`);
    return this.result as MethodTypes;
  }
}

class ExposedUpdateBridgeMethodVisitor extends UpdateBridgeMethodVisitor {
  public rewrite(expression: Expression): Expression {
    return this.updateExpression(expression);
  }
}

function methodTypes(returnedType: Type, parameterTypes: Type | Types | null): MethodTypes {
  const result = new MethodTypes();
  result.returnedType = returnedType;
  result.parameterTypes = parameterTypes;
  return result;
}

function classFile(internalName: string): ClassFile {
  return new ClassFile(52, 0, 0, internalName, "java/lang/Object", null, null, null, null);
}

function body(internalName: string, outer: ClassFileBodyDeclaration | null = null): ClassFileBodyDeclaration {
  return new ClassFileBodyDeclaration(classFile(internalName), null, null, outer);
}

function method(
  ownerBody: ClassFileBodyDeclaration,
  flags: number,
  name: string,
  descriptor: string,
  parameterTypes: Type | Types | null,
  expression: Expression,
  returnStatement = true,
): ClassFileMethodDeclaration {
  const declaration = new ClassFileMethodDeclaration(
    ownerBody,
    ownerBody.getClassFile(),
    new Method(flags, name, descriptor, null, null),
    name,
    PrimitiveType.TYPE_INT,
    parameterTypes,
    new Map(),
    new Map(),
  );
  declaration.setStatements(
    returnStatement
      ? new ReturnExpressionStatement(expression)
      : new ExpressionStatement(expression),
  );
  return declaration;
}

function setMethods(
  ownerBody: ClassFileBodyDeclaration,
  ...methods: ClassFileConstructorOrMethodDeclaration[]
): DefaultList<ClassFileConstructorOrMethodDeclaration | null> {
  const list = new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(methods);
  ownerBody.setMethodDeclarations(list);
  return list;
}

function local(
  typeMaker: TypeMaker,
  index: number,
  type: Type = ObjectType.TYPE_OBJECT,
): ClassFileLocalVariableReferenceExpression {
  return new ClassFileLocalVariableReferenceExpression(
    1,
    0,
    type.isPrimitiveType()
      ? new PrimitiveLocalVariable(index, 0, type as PrimitiveType, `v${index}`)
      : new ObjectLocalVariable(typeMaker, index, 0, type, `v${index}`),
  );
}

function bridgeCall(
  ownerType: ObjectType,
  name: string,
  descriptor: string,
  parameters: BaseExpression | null,
  lineNumber = 90,
): ClassFileMethodInvocationExpression {
  return new ClassFileMethodInvocationExpression(
    lineNumber,
    null,
    PrimitiveType.TYPE_INT,
    new ObjectTypeReferenceExpression(ownerType),
    ownerType.getInternalName()!,
    name,
    descriptor,
    null,
    parameters,
  );
}

function errorName(action: () => void): string {
  try {
    action();
    return "none";
  } catch (error) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("UpdateBridgeMethodVisitor indexes only valid access methods, traverses class inners, and retains source lists", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedUpdateBridgeMethodVisitor(typeMaker);
  const root = body("sample/Root");
  const nestedBody = body("sample/Root$Nested", root);
  const nestedType = new ClassFileClassDeclaration(
    null,
    0,
    "sample/Root$Nested",
    "Nested",
    null,
    null,
    null,
    nestedBody,
  );
  root.setInnerTypeDeclarations(new DefaultList<ClassFileTypeDeclaration | null>(nestedType));

  const rootType = new ObjectType("sample/Root", "sample.Root", "Root");
  const nestedTypeValue = new ObjectType("sample/Root$Nested", "sample.Root.Nested", "Nested");
  const validRoot = method(
    root,
    Constants.ACC_STATIC,
    "access$000",
    "()I",
    null,
    new FieldReferenceExpression(
      PrimitiveType.TYPE_INT,
      new ObjectTypeReferenceExpression(rootType),
      "sample/Root",
      "value",
      "I",
    ),
  );
  const invalidName = method(
    root,
    Constants.ACC_STATIC,
    "helper",
    "()I",
    null,
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1),
  );
  const invalidNonStatic = method(
    root,
    0,
    "access$001",
    "()I",
    null,
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 2),
  );
  const validNested = method(
    nestedBody,
    Constants.ACC_STATIC,
    "access$100",
    "()I",
    null,
    new FieldReferenceExpression(
      PrimitiveType.TYPE_INT,
      new ObjectTypeReferenceExpression(nestedTypeValue),
      "sample/Root$Nested",
      "value",
      "I",
    ),
  );
  const rootMethods = setMethods(root, validRoot, invalidName, invalidNonStatic);
  const nestedMethods = setMethods(nestedBody, validNested);

  assert.equal(visitor.init(root), true);
  assert.equal(root.getMethodDeclarations(), rootMethods);
  assert.equal(rootMethods.size(), 3);
  assert.equal(nestedBody.getMethodDeclarations(), nestedMethods);
  assert.equal(nestedMethods.size(), 1);

  const rootReplacement = visitor.rewrite(bridgeCall(rootType, "access$000", "()I", null));
  const nestedReplacement = visitor.rewrite(
    bridgeCall(nestedTypeValue, "access$100", "()I", null),
  );
  assert.ok(rootReplacement instanceof FieldReferenceExpression);
  assert.ok(nestedReplacement instanceof FieldReferenceExpression);
  assert.equal(visitor.rewrite(bridgeCall(rootType, "helper", "()I", null)).isMethodInvocationExpression(), true);

  const empty = body("sample/Empty");
  assert.equal(visitor.init(empty), false);
  assert.equal(visitor.rewrite(bridgeCall(rootType, "access$000", "()I", null)).isMethodInvocationExpression(), true);
});

test("UpdateBridgeMethodVisitor validates local slots including wide parameters", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedUpdateBridgeMethodVisitor(typeMaker);
  const ownerBody = body("sample/Slots");
  const ownerType = new ObjectType("sample/Slots", "sample.Slots", "Slots");
  const targetType = new ObjectType("sample/Target", "sample.Target", "Target");
  const target = new ObjectTypeReferenceExpression(targetType);
  const validParameters = new Expressions(
    local(typeMaker, 0, PrimitiveType.TYPE_LONG),
    local(typeMaker, 2, PrimitiveType.TYPE_INT),
  );
  const invalidParameters = new Expressions(
    local(typeMaker, 0, PrimitiveType.TYPE_LONG),
    local(typeMaker, 1, PrimitiveType.TYPE_INT),
  );
  const valid = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$010",
    "(JI)I",
    new Types(PrimitiveType.TYPE_LONG, PrimitiveType.TYPE_INT),
    new MethodInvocationExpression(
      PrimitiveType.TYPE_INT,
      target,
      "sample/Target",
      "combine",
      "(JI)I",
      validParameters,
    ),
  );
  const invalid = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$011",
    "(JI)I",
    new Types(PrimitiveType.TYPE_LONG, PrimitiveType.TYPE_INT),
    new MethodInvocationExpression(
      PrimitiveType.TYPE_INT,
      target,
      "sample/Target",
      "combine",
      "(JI)I",
      invalidParameters,
    ),
  );
  setMethods(ownerBody, valid, invalid);

  assert.equal(visitor.init(ownerBody), true);
  const actualParameters = new Expressions(
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 7),
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 8),
  );
  const replaced = visitor.rewrite(
    bridgeCall(ownerType, "access$010", "(JI)I", actualParameters),
  );
  assert.ok(replaced instanceof ClassFileMethodInvocationExpression);
  assert.equal(replaced.getParameters(), actualParameters);
  assert.equal(typeMaker.calls[0], "sample/Target.combine(JI)I");
  assert.equal(
    visitor.rewrite(bridgeCall(ownerType, "access$011", "(JI)I", actualParameters)).isMethodInvocationExpression(),
    true,
  );
});

test("UpdateBridgeMethodVisitor rewrites field, static method, and instance method bridge calls with source identity", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedUpdateBridgeMethodVisitor(typeMaker);
  const ownerBody = body("sample/Owner");
  const ownerType = new ObjectType("sample/Owner", "sample.Owner", "Owner");
  const targetType = new ObjectType("sample/Target", "sample.Target", "Target");
  const staticOwner = new ObjectTypeReferenceExpression(ownerType, false);
  const fieldBridge = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$000",
    "()I",
    null,
    new FieldReferenceExpression(
      PrimitiveType.TYPE_INT,
      staticOwner,
      "sample/Owner",
      "value",
      "I",
    ),
  );
  const staticTarget = new ObjectTypeReferenceExpression(targetType);
  const staticBridge = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$001",
    "(I)I",
    PrimitiveType.TYPE_INT,
    new MethodInvocationExpression(
      PrimitiveType.TYPE_INT,
      staticTarget,
      "sample/Target",
      "staticCall",
      "(I)I",
      local(typeMaker, 0, PrimitiveType.TYPE_INT),
    ),
  );
  const instanceBridge = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$002",
    "(Lsample/Target;II)I",
    new Types(targetType, PrimitiveType.TYPE_INT, PrimitiveType.TYPE_INT),
    new MethodInvocationExpression(
      PrimitiveType.TYPE_INT,
      local(typeMaker, 0, targetType),
      "sample/Target",
      "instanceCall",
      "(II)I",
      new Expressions(
        local(typeMaker, 1, PrimitiveType.TYPE_INT),
        local(typeMaker, 2, PrimitiveType.TYPE_INT),
      ),
    ),
  );
  setMethods(ownerBody, fieldBridge, staticBridge, instanceBridge);
  assert.equal(visitor.init(ownerBody), true);

  const fieldCall = bridgeCall(ownerType, "access$000", "()I", null, 41);
  const fieldReplacement = visitor.rewrite(fieldCall);
  assert.ok(fieldReplacement instanceof FieldReferenceExpression);
  assert.equal(fieldReplacement.getLineNumber(), 41);
  assert.equal(fieldReplacement.getExpression(), staticOwner);
  assert.equal(staticOwner.isExplicit(), true);

  const one = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1);
  const staticParameters = new Expressions(one);
  const staticReplacement = visitor.rewrite(
    bridgeCall(ownerType, "access$001", "(I)I", staticParameters, 42),
  );
  assert.ok(staticReplacement instanceof ClassFileMethodInvocationExpression);
  assert.equal(staticReplacement.getExpression(), staticTarget);
  assert.equal(staticReplacement.getParameters(), staticParameters);
  assert.equal(staticReplacement.getLineNumber(), 42);

  const receiver = new ObjectTypeReferenceExpression(targetType, false);
  const first = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 2);
  const second = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 3);
  const actualParameters = new Expressions(receiver, first, second);
  const instanceReplacement = visitor.rewrite(
    bridgeCall(ownerType, "access$002", "(Lsample/Target;II)I", actualParameters, 43),
  );
  assert.ok(instanceReplacement instanceof ClassFileMethodInvocationExpression);
  assert.equal(instanceReplacement.getExpression(), receiver);
  assert.ok(instanceReplacement.getParameters() instanceof Expressions);
  assert.notEqual(instanceReplacement.getParameters(), actualParameters);
  assert.deepEqual(instanceReplacement.getParameters().getList().toArray(), [first, second]);
});

test("UpdateBridgeMethodVisitor reproduces binary, post, pre, and integer bridge replacement forms", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedUpdateBridgeMethodVisitor(typeMaker);
  const ownerBody = body("sample/Operators");
  const ownerType = new ObjectType("sample/Operators", "sample.Operators", "Operators");
  const staticField = new FieldReferenceExpression(
    PrimitiveType.TYPE_INT,
    new ObjectTypeReferenceExpression(ownerType, false),
    "sample/Operators",
    "value",
    "I",
  );
  const instanceField = new FieldReferenceExpression(
    PrimitiveType.TYPE_INT,
    local(typeMaker, 0, ownerType),
    "sample/Operators",
    "value",
    "I",
  );
  const binaryOne = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$100",
    "(I)I",
    PrimitiveType.TYPE_INT,
    new BinaryOperatorExpression(
      1,
      PrimitiveType.TYPE_INT,
      staticField,
      "=",
      local(typeMaker, 0, PrimitiveType.TYPE_INT),
      16,
    ),
    false,
  );
  const binaryTwo = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$101",
    "(Lsample/Operators;I)I",
    new Types(ownerType, PrimitiveType.TYPE_INT),
    new BinaryOperatorExpression(
      1,
      PrimitiveType.TYPE_INT,
      instanceField,
      "+=",
      local(typeMaker, 1, PrimitiveType.TYPE_INT),
      14,
    ),
    false,
  );
  const post = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$102",
    "()I",
    null,
    new PostOperatorExpression(staticField, "++"),
    false,
  );
  const pre = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$103",
    "(Lsample/Operators;)I",
    ownerType,
    new PreOperatorExpression("++", instanceField),
    false,
  );
  const constant = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 7);
  const integer = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$104",
    "()I",
    null,
    constant,
  );
  setMethods(ownerBody, binaryOne, binaryTwo, post, pre, integer);
  assert.equal(visitor.init(ownerBody), true);

  const value = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 11);
  const oneReplacement = visitor.rewrite(
    bridgeCall(ownerType, "access$100", "(I)I", value, 50),
  );
  assert.ok(oneReplacement instanceof BinaryOperatorExpression);
  assert.equal(oneReplacement.getRightExpression(), value);
  assert.equal(oneReplacement.getPriority(), 16);

  const receiver = new ObjectTypeReferenceExpression(ownerType);
  const valueTwo = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 12);
  const twoReplacement = visitor.rewrite(
    bridgeCall(
      ownerType,
      "access$101",
      "(Lsample/Operators;I)I",
      new Expressions(receiver, valueTwo),
      51,
    ),
  );
  assert.ok(twoReplacement instanceof BinaryOperatorExpression);
  assert.equal(twoReplacement.getLeftExpression().getExpression(), receiver);
  assert.equal(twoReplacement.getRightExpression(), valueTwo);

  const postReplacement = visitor.rewrite(bridgeCall(ownerType, "access$102", "()I", null, 52));
  assert.ok(postReplacement instanceof PostOperatorExpression);
  assert.equal(postReplacement.getExpression().getExpression(), staticField.getExpression());

  const preReceiver = new ObjectTypeReferenceExpression(ownerType);
  const preReplacement = visitor.rewrite(
    bridgeCall(ownerType, "access$103", "(Lsample/Operators;)I", preReceiver, 53),
  );
  assert.ok(preReplacement instanceof PreOperatorExpression);
  assert.equal(preReplacement.getExpression().getExpression(), preReceiver);

  assert.equal(visitor.rewrite(bridgeCall(ownerType, "access$104", "()I", null, 54)), constant);
});

test("UpdateBridgeMethodVisitor keeps Java cast, null, and source-ordered partial mutation boundaries", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedUpdateBridgeMethodVisitor(typeMaker);
  const ownerBody = body("sample/Failures");
  const ownerType = new ObjectType("sample/Failures", "sample.Failures", "Failures");
  const targetType = new ObjectType("sample/Target", "sample.Target", "Target");
  const bridge = method(
    ownerBody,
    Constants.ACC_STATIC,
    "access$000",
    "(Lsample/Target;)I",
    targetType,
    new MethodInvocationExpression(
      PrimitiveType.TYPE_INT,
      local(typeMaker, 0, targetType),
      "sample/Target",
      "value",
      "()I",
      null,
    ),
  );
  setMethods(ownerBody, bridge);
  assert.equal(visitor.init(ownerBody), true);

  const baseInvocation = new MethodInvocationExpression(
    PrimitiveType.TYPE_INT,
    new ObjectTypeReferenceExpression(ownerType),
    "sample/Failures",
    "access$000",
    "(Lsample/Target;)I",
    null,
  );
  assert.equal(errorName(() => visitor.rewrite(baseInvocation)), "ClassCastException");

  const actual = bridgeCall(ownerType, "access$000", "(Lsample/Target;)I", null);
  assert.equal(errorName(() => visitor.rewrite(actual)), "NullPointerException");

  const outer = new MethodInvocationExpression(
    PrimitiveType.TYPE_INT,
    actual,
    "sample/Target",
    "outer",
    "()I",
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1),
  );
  assert.equal(errorName(() => visitor.visitMethodInvocationExpression(outer)), "NullPointerException");
  assert.equal(outer.getExpression(), actual);

  assert.equal(
    errorName(() => visitor.init(null as unknown as ClassFileBodyDeclaration)),
    "NullPointerException",
  );

  const invalidDeclaration = new MethodDeclaration(
    Constants.ACC_STATIC,
    "access$999",
    PrimitiveType.TYPE_INT,
    "()I",
    new ReturnExpressionStatement(new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1)),
  );
  const invalidList = setMethods(ownerBody, bridge);
  invalidList.set(
    0,
    invalidDeclaration as unknown as ClassFileConstructorOrMethodDeclaration,
  );
  assert.equal(errorName(() => visitor.init(ownerBody)), "ClassCastException");
});
