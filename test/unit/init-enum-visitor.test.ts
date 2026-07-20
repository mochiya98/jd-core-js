import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ConstructorDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import {
  ClassFileEnumDeclaration,
  ClassFileEnumDeclarationClassFileConstant,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { InitEnumVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitEnumVisitor.ts";

function classFile(internalName: string): ClassFile {
  return new ClassFile(
    52,
    0,
    0,
    internalName,
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
}

function body(internalName: string): ClassFileBodyDeclaration {
  return new ClassFileBodyDeclaration(classFile(internalName), null, null, null);
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => error instanceof Error && error.name === name);
}

function allocation(
  internalName: string,
  name: string,
  index: number,
  lineNumber: number,
  payload?: StringConstantExpression,
  castIndex = false,
): { expression: NewExpression; parameters: Expressions } {
  const indexExpression = new IntegerConstantExpression(
    PrimitiveType.TYPE_INT,
    index,
  );
  const parameters = new Expressions(
    new StringConstantExpression(name),
    castIndex
      ? new CastExpression(PrimitiveType.TYPE_INT, indexExpression)
      : indexExpression,
    ...(payload === undefined ? [] : [payload]),
  );
  const expression = new NewExpression(
    lineNumber,
    new ObjectType(internalName, internalName.replaceAll("/", "."), name),
    "()V",
  );
  expression.setParameters(parameters);
  return { expression, parameters };
}

function enumField(
  name: string,
  expression: NewExpression,
): ClassFileFieldDeclaration {
  return new ClassFileFieldDeclaration(
    DeclarationFlag.ENUM,
    expression.getObjectType(),
    new FieldDeclarator(name, new ExpressionVariableInitializer(expression)),
  );
}

class ExposedInitEnumVisitor extends InitEnumVisitor {
  public addConstant(index: number, name: string): void {
    this.constants.add(
      new ClassFileEnumDeclarationClassFileConstant(0, name, index, null, null),
    );
  }

  public currentBody(): ClassFileBodyDeclaration | null {
    return this.bodyDeclaration;
  }
}

test("InitEnumVisitor extracts, sorts, copies, and retains enum constant state exactly", () => {
  const declarationBody = body("sample/Enum");
  const anonymousBody = body("sample/Enum$1");
  const anonymousType = new ClassFileEnumDeclaration(
    null,
    0,
    "sample/Enum$1",
    "Anonymous",
    null,
    anonymousBody,
  );
  declarationBody.setInnerTypeDeclarations(new DefaultList([anonymousType]));

  const two = allocation("sample/Enum", "TWO", 2, 22);
  const zero = allocation("sample/Enum", "ZERO", 0, 20);
  const payload = new StringConstantExpression("payload");
  const one = allocation("sample/Enum$1", "ONE", 1, 21, payload, true);
  const fields = [
    enumField("TWO", two.expression),
    enumField("ZERO", zero.expression),
    enumField("ONE", one.expression),
  ];
  declarationBody.setFieldDeclarations(new DefaultList(fields));

  const visitor = new InitEnumVisitor();
  visitor.visitBodyDeclaration(declarationBody);
  const constants = visitor.getConstants();

  assert.deepEqual(constants.toArray().map((constant) => constant.getName()), [
    "ZERO",
    "ONE",
    "TWO",
  ]);
  assert.deepEqual(constants.toArray().map((constant) => constant.getIndex()), [0, 1, 2]);
  assert.deepEqual(constants.toArray().map((constant) => constant.getLineNumber()), [20, 21, 22]);
  assert.equal(constants.get(0).getArguments(), null);
  assert.equal(constants.get(1).getArguments(), one.parameters);
  assert.equal(constants.get(1).getBodyDeclaration(), anonymousBody);
  assert.equal(one.parameters.size(), 1);
  assert.equal(one.parameters.get(0), payload);
  assert.equal(two.parameters.size(), 2);
  assert.equal(zero.parameters.size(), 2);
  assert.ok(fields.every((field) => field.getFlags() === (DeclarationFlag.ENUM | DeclarationFlag.SYNTHETIC)));

  constants.remove(0);
  assert.equal(visitor.getConstants().size(), 3);

  visitor.visitFieldDeclarator(new FieldDeclarator("STALE"));
  const stale = visitor.getConstants().toArray().find((constant) => constant.getName() === "STALE");
  assert.ok(stale);
  assert.equal(stale.getIndex(), 1);
  assert.equal(stale.getArguments(), one.parameters);
  assert.equal(stale.getBodyDeclaration(), null);

  const overflow = new ExposedInitEnumVisitor();
  overflow.addConstant(-1, "NEGATIVE_ONE");
  overflow.addConstant(0x7fffffff, "MAX");
  const firstOverflowCopy = overflow.getConstants();
  const secondOverflowCopy = overflow.getConstants();
  assert.deepEqual(firstOverflowCopy.toArray().map((constant) => constant.getName()), [
    "MAX",
    "NEGATIVE_ONE",
  ]);
  assert.deepEqual(secondOverflowCopy.toArray().map((constant) => constant.getName()), [
    "NEGATIVE_ONE",
    "MAX",
  ]);
});

test("InitEnumVisitor rewrites enum constructors with Java branch and mutation timing", () => {
  const visitor = new InitEnumVisitor();
  const anonymous = new ConstructorDeclaration(
    DeclarationFlag.PUBLIC | DeclarationFlag.ANONYMOUS,
    null,
    "()V",
    null,
  );
  visitor.visitConstructorDeclaration(anonymous);
  assert.equal(anonymous.getFlags(), DeclarationFlag.SYNTHETIC);

  const short = new ConstructorDeclaration(
    DeclarationFlag.PUBLIC,
    null,
    "()V",
    new CommentStatement("only"),
  );
  visitor.visitConstructorDeclaration(short);
  assert.equal(short.getFlags(), DeclarationFlag.SYNTHETIC);

  const name = new FormalParameter(ObjectType.TYPE_STRING, "name");
  const index = new FormalParameter(PrimitiveType.TYPE_INT, "index");
  const payload = new FormalParameter(ObjectType.TYPE_OBJECT, "payload");
  const parameters = new FormalParameters(name, index, payload);
  const superCall = new CommentStatement("super");
  const bodyStatement = new CommentStatement("body");
  const statements = new Statements(superCall, bodyStatement);
  const ordinary = new ConstructorDeclaration(
    DeclarationFlag.PUBLIC,
    parameters,
    "()V",
    statements,
  );
  visitor.visitConstructorDeclaration(ordinary);
  assert.equal(ordinary.getFlags(), 0);
  assert.deepEqual(parameters.toArray(), [payload]);
  assert.deepEqual(statements.toArray(), [bodyStatement]);

  const wrongParameters = new ConstructorDeclaration(
    0,
    new FormalParameter(PrimitiveType.TYPE_INT, "single"),
    "()V",
    new Statements(new CommentStatement("a"), new CommentStatement("b")),
  );
  assertJavaError(
    () => visitor.visitConstructorDeclaration(wrongParameters),
    "ClassCastException",
  );
  assert.equal(wrongParameters.getStatements()?.size(), 2);

  assertJavaError(
    () => visitor.visitConstructorDeclaration(new ConstructorDeclaration(0, null, "()V", null)),
    "NullPointerException",
  );
});

test("InitEnumVisitor preserves method and field gates plus nominal casts", () => {
  const declarationBody = body("sample/Enum");
  const owner = declarationBody.getClassFile();
  const values = new ClassFileMethodDeclaration(
    declarationBody,
    owner,
    new Method(DeclarationFlag.PUBLIC, "values", "()[Lsample/Enum;", null, null),
    "values",
    ObjectType.TYPE_OBJECT,
    null,
    null,
    null,
  );
  const valueOf = new ClassFileMethodDeclaration(
    declarationBody,
    owner,
    new Method(DeclarationFlag.STATIC, "valueOf", "()Lsample/Enum;", null, null),
    "valueOf",
    ObjectType.TYPE_OBJECT,
    null,
    null,
    null,
  );
  const helper = new ClassFileMethodDeclaration(
    declarationBody,
    owner,
    new Method(DeclarationFlag.PUBLIC, "helper", "()V", null, null),
    "helper",
    PrimitiveType.TYPE_VOID,
    null,
    null,
    null,
  );
  const visitor = new InitEnumVisitor();
  visitor.visitMethodDeclaration(values);
  visitor.visitMethodDeclaration(valueOf);
  visitor.visitMethodDeclaration(helper);
  assert.equal(values.getFlags(), DeclarationFlag.PUBLIC | DeclarationFlag.SYNTHETIC);
  assert.equal(valueOf.getFlags(), DeclarationFlag.STATIC | DeclarationFlag.SYNTHETIC);
  assert.equal(helper.getFlags(), DeclarationFlag.PUBLIC);

  visitor.visitMethodDeclaration(
    new MethodDeclaration(DeclarationFlag.PUBLIC, "helper", PrimitiveType.TYPE_VOID, "()V"),
  );
  assertJavaError(
    () => visitor.visitMethodDeclaration(
      new MethodDeclaration(DeclarationFlag.PUBLIC, "values", PrimitiveType.TYPE_VOID, "()V"),
    ),
    "ClassCastException",
  );
  assertJavaError(
    () => visitor.visitMethodDeclaration(
      new MethodDeclaration(DeclarationFlag.PUBLIC, null, PrimitiveType.TYPE_VOID, "()V"),
    ),
    "NullPointerException",
  );

  visitor.visitFieldDeclaration(
    new FieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("plain")),
  );
  assertJavaError(
    () => visitor.visitFieldDeclaration(
      new FieldDeclaration(DeclarationFlag.ENUM, PrimitiveType.TYPE_INT, new FieldDeclarator("bad")),
    ),
    "ClassCastException",
  );
});

test("InitEnumVisitor preserves body cast failures and source-ordered partial mutation", () => {
  const visitor = new ExposedInitEnumVisitor();
  assertJavaError(
    () => visitor.visitBodyDeclaration(new BodyDeclaration("sample/Plain", null as never)),
    "ClassCastException",
  );
  assertJavaError(
    () => visitor.visitBodyDeclaration(null as never),
    "NullPointerException",
  );
  assert.equal(visitor.currentBody(), null);
  assert.equal(visitor.getConstants().size(), 0);

  const failedBody = body("sample/Failed");
  const valid = allocation("sample/Failed", "VALID", 4, 14);
  const validField = enumField("VALID", valid.expression);
  const failedFields = new DefaultList<ClassFileFieldDeclaration | null>([validField]);
  failedBody.setFieldDeclarations(failedFields);
  failedFields.add(null);
  assertJavaError(() => visitor.visitBodyDeclaration(failedBody), "NullPointerException");
  assert.equal(visitor.currentBody(), failedBody);
  assert.equal(validField.getFlags(), DeclarationFlag.ENUM | DeclarationFlag.SYNTHETIC);
  assert.equal(visitor.getConstants().get(0).getName(), "VALID");

  const wrongParameters = new NewExpression(
    1,
    ObjectType.TYPE_OBJECT,
    "()V",
  );
  wrongParameters.setParameters(new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1));
  assertJavaError(() => visitor.visitNewExpression(wrongParameters), "ClassCastException");

  const tooShort = new NewExpression(1, ObjectType.TYPE_OBJECT, "()V");
  tooShort.setParameters(
    new Expressions(new StringConstantExpression("ONLY")),
  );
  assertJavaError(() => visitor.visitNewExpression(tooShort), "IndexOutOfBoundsException");
});
