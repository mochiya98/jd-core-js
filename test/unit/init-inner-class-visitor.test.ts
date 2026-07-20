import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AnnotationDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AnnotationDeclaration.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import { ConstructorDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { EnumDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/EnumDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import { InterfaceDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InterfaceDeclaration.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { ConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { SuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { InitInnerClassVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInnerClassVisitor.ts";

function classFile(name: string, outer: ClassFile | null = null): ClassFile {
  const value = new ClassFile(
    52,
    0,
    0,
    name,
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  if (outer !== null) value.setOuterClassFile(outer);
  return value;
}

function objectType(name: string): ObjectType {
  const simpleName = name.slice(name.lastIndexOf("/") + 1);
  return new ObjectType(name, name.replaceAll("/", "."), simpleName);
}

function assignment(
  name: string,
  ownerType: ObjectType,
  fieldType: Type = PrimitiveType.TYPE_INT,
): ExpressionStatement {
  const field = new FieldReferenceExpression(
    fieldType,
    new ThisExpression(ownerType),
    ownerType.getInternalName(),
    name,
    fieldType.getDescriptor(),
  );
  return new ExpressionStatement(
    new BinaryOperatorExpression(
      1,
      fieldType,
      field,
      "=",
      new IntegerConstantExpression(PrimitiveType.TYPE_INT, 0),
      16,
    ),
  );
}

function superCall(): ExpressionStatement {
  return new ExpressionStatement(
    new SuperConstructorInvocationExpression(
      objectType("java/lang/Object"),
      "()V",
      null,
    ),
  );
}

function constructor(
  body: ClassFileBodyDeclaration,
  owner: ClassFile,
  statements: Statements | null,
): ClassFileConstructorDeclaration {
  const declaration = new ClassFileConstructorDeclaration(
    body,
    owner,
    new Method(0, "<init>", "()V", null, null),
    null,
    null,
    null,
    null,
    null,
    null,
    1,
  );
  declaration.setStatements(statements);
  return declaration;
}

function method(
  body: ClassFileBodyDeclaration,
  owner: ClassFile,
  statements: Statements,
): ClassFileMethodDeclaration {
  const declaration = new ClassFileMethodDeclaration(
    body,
    owner,
    new Method(0, "run", "()V", null, null),
    "run",
    PrimitiveType.TYPE_VOID,
    null,
    null,
    null,
  );
  declaration.setStatements(statements);
  return declaration;
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

class ExposedInitInnerClassVisitor extends InitInnerClassVisitor {
  public seedState(): void {
    this.outerTypeFieldName = "this$0";
    this.syntheticInnerFieldNames.add("val$x");
  }

  public getOuterTypeFieldName(): string | null {
    return this.outerTypeFieldName;
  }

  public getSyntheticInnerFieldNames(): DefaultList<string | null> {
    return this.syntheticInnerFieldNames;
  }

  public rewriteFieldReferenceWithoutBody(
    expression: FieldReferenceExpression,
  ): void {
    this.updateFieldDeclarationsAndReferencesVisitor.visitFieldReferenceExpression(
      expression,
    );
  }
}

test("InitInnerClassVisitor delegates all type declarations to their bodies", () => {
  const visitor = new InitInnerClassVisitor();
  const declarations = [
    (body: ClassFileBodyDeclaration) =>
      new AnnotationDeclaration(null, 0, "sample/Annotation", "Annotation", null, body),
    (body: ClassFileBodyDeclaration) =>
      new ClassDeclaration(0, "sample/Class", "Class", body),
    (body: ClassFileBodyDeclaration) =>
      new EnumDeclaration(0, "sample/Enum", "Enum", null, body),
    (body: ClassFileBodyDeclaration) =>
      new InterfaceDeclaration(
        null,
        0,
        "sample/Interface",
        "Interface",
        null,
        null,
        body,
      ),
  ];

  for (const [index, createDeclaration] of declarations.entries()) {
    const body = new ClassFileBodyDeclaration(
      classFile(`sample/Body${String(index)}`),
      null,
      null,
      null,
    );
    body.setOuterTypeFieldName("stale");
    createDeclaration(body).accept(visitor);
    assert.equal(body.getOuterTypeFieldName(), null);
  }
});

test("InitInnerClassVisitor rewrites captured fields without initialized body state", () => {
  const visitor = new ExposedInitInnerClassVisitor();
  const expression = new FieldReferenceExpression(
    PrimitiveType.TYPE_INT,
    new ThisExpression(objectType("sample/Inner")),
    "sample/Inner",
    "val$x",
    PrimitiveType.TYPE_INT.getDescriptor(),
  );

  visitor.rewriteFieldReferenceWithoutBody(expression);

  assert.equal(expression.getName(), "x");
  assert.equal(expression.getExpression(), null);
});

test("InitInnerClassVisitor removes setup, marks fields, and rewrites captured references", () => {
  const outerClass = classFile("sample/Outer");
  const innerClass = classFile("sample/Outer$1", outerClass);
  const outerBody = new ClassFileBodyDeclaration(outerClass, null, null, null);
  const body = new ClassFileBodyDeclaration(innerClass, null, null, outerBody);
  const innerType = objectType("sample/Outer$1");
  const outerType = objectType("sample/Outer");

  const constructorDeclaration = constructor(
    body,
    innerClass,
    new Statements(
      assignment("this$0", innerType, outerType),
      assignment("val$x", innerType),
      superCall(),
    ),
  );
  constructorDeclaration.setFormalParameters(
    new FormalParameters(
      new FormalParameter(outerType, "outer"),
      new FormalParameter(PrimitiveType.TYPE_INT, "value"),
      new FormalParameter(PrimitiveType.TYPE_INT, "captured"),
    ),
  );

  const sameBodyOuter = new FieldReferenceExpression(
    7,
    outerType,
    new ThisExpression(6, innerType),
    innerClass.getInternalTypeName()!,
    "this$0",
    outerType.getDescriptor(),
  );
  const captured = new FieldReferenceExpression(
    PrimitiveType.TYPE_INT,
    new ThisExpression(innerType),
    innerClass.getInternalTypeName()!,
    "val$x",
    "I",
  );
  const localStatement = new ExpressionStatement(
    new LocalVariableReferenceExpression(9, outerType, "this$0"),
  );
  const allocation = new NewExpression(10, objectType("sample/Target"), "(Lsample/Outer;)V");
  allocation.setParameters(
    new LocalVariableReferenceExpression(10, outerType, "this$0"),
  );
  const methodDeclaration = method(
    body,
    innerClass,
    new Statements(
      new ExpressionStatement(sameBodyOuter),
      new ExpressionStatement(captured),
      localStatement,
      new ExpressionStatement(allocation),
    ),
  );

  const outerField = new ClassFileFieldDeclaration(
    0,
    outerType,
    new FieldDeclarator("this$0"),
  );
  const capturedField = new ClassFileFieldDeclaration(
    0,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("val$x"),
  );
  const ordinaryField = new ClassFileFieldDeclaration(
    0,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("ordinary"),
  );
  body.setFieldDeclarations(
    new DefaultList([outerField, capturedField, ordinaryField]),
  );
  body.setMethodDeclarations(
    new DefaultList([constructorDeclaration, methodDeclaration]),
  );

  body.accept(new InitInnerClassVisitor());

  const remainingStatements = constructorDeclaration.getStatements();
  assert.ok(remainingStatements instanceof Statements);
  assert.equal(remainingStatements.size(), 1);
  assert.ok(
    remainingStatements
      .getFirst()
      .getExpression()
      .isSuperConstructorInvocationExpression(),
  );
  const parameters = constructorDeclaration.getFormalParameters();
  assert.ok(parameters instanceof FormalParameters);
  assert.deepEqual(
    Array.from(parameters, (parameter) => parameter.getName()),
    ["value"],
  );
  assert.equal(body.getOuterTypeFieldName(), "this$0");
  assert.deepEqual(
    Array.from(body.getSyntheticInnerFieldNames() ?? []),
    ["val$x"],
  );
  assert.equal(
    (constructorDeclaration.getFlags() & DeclarationFlag.ANONYMOUS) !== 0,
    true,
  );
  assert.equal((outerField.getFlags() & DeclarationFlag.SYNTHETIC) !== 0, true);
  assert.equal(
    (capturedField.getFlags() & DeclarationFlag.SYNTHETIC) !== 0,
    true,
  );
  assert.equal(
    (ordinaryField.getFlags() & DeclarationFlag.SYNTHETIC) !== 0,
    false,
  );

  assert.equal(sameBodyOuter.getName(), "this");
  assert.ok(sameBodyOuter.getExpression() instanceof ObjectTypeReferenceExpression);
  assert.equal(sameBodyOuter.getExpression().getLineNumber(), 6);
  assert.equal(captured.getName(), "x");
  assert.equal(captured.getExpression(), null);

  const rewrittenLocal = localStatement.getExpression();
  assert.ok(rewrittenLocal instanceof FieldReferenceExpression);
  assert.equal(rewrittenLocal.getName(), "this");
  assert.ok(rewrittenLocal.getExpression() instanceof ObjectTypeReferenceExpression);
  assert.equal(rewrittenLocal.getExpression().getLineNumber(), 9);

  const rewrittenParameter = allocation.getParameters();
  assert.ok(rewrittenParameter instanceof FieldReferenceExpression);
  assert.equal(rewrittenParameter.getName(), "this");
  assert.equal(rewrittenParameter.getExpression().getLineNumber(), 10);
});

test("InitInnerClassVisitor preserves constructor gates and source-ordered state", () => {
  const outerClass = classFile("sample/Outer");
  const innerClass = classFile("sample/Outer$Inner", outerClass);
  const body = new ClassFileBodyDeclaration(innerClass, null, null, null);
  const innerType = objectType("sample/Outer$Inner");
  const outerType = objectType("sample/Outer");

  const delegated = constructor(
    body,
    innerClass,
    new Statements(
      new ExpressionStatement(
        new ConstructorInvocationExpression(innerType, "()V", null),
      ),
    ),
  );
  delegated.setFormalParameters(
    new FormalParameters(
      new FormalParameter(outerType, "outer"),
      new FormalParameter(PrimitiveType.TYPE_INT, "value"),
    ),
  );
  body.setMethodDeclarations(new DefaultList([delegated]));
  body.accept(new InitInnerClassVisitor());

  const delegatedStatements = delegated.getStatements();
  assert.ok(delegatedStatements instanceof Statements);
  assert.equal(delegatedStatements.size(), 1);
  const delegatedParameters = delegated.getFormalParameters();
  assert.ok(delegatedParameters instanceof FormalParameters);
  assert.deepEqual(
    Array.from(delegatedParameters, (parameter) => parameter.getName()),
    ["value"],
  );
  assert.equal(body.getOuterTypeFieldName(), null);
  assert.equal(body.getSyntheticInnerFieldNames(), null);

  const stateBody = new ClassFileBodyDeclaration(innerClass, null, null, null);
  const first = constructor(
    stateBody,
    innerClass,
    new Statements(
      assignment("this$0", innerType, outerType),
      assignment("val$first", innerType),
      superCall(),
    ),
  );
  first.setFormalParameters(
    new FormalParameters(
      new FormalParameter(outerType, "outer"),
      new FormalParameter(PrimitiveType.TYPE_INT, "captured"),
    ),
  );
  const second = constructor(
    stateBody,
    innerClass,
    new Statements(superCall()),
  );
  stateBody.setMethodDeclarations(new DefaultList([first, second]));
  stateBody.accept(new InitInnerClassVisitor());

  assert.equal(stateBody.getOuterTypeFieldName(), "this$0");
  assert.equal(stateBody.getSyntheticInnerFieldNames(), null);
});

test("InitInnerClassVisitor clears scalar parameters and uses Java digit rules", () => {
  const outerClass = classFile("sample/Outer");
  const unicodeAnonymous = classFile("sample/Outer$١٢", outerClass);
  const body = new ClassFileBodyDeclaration(unicodeAnonymous, null, null, null);
  const declaration = constructor(
    body,
    unicodeAnonymous,
    new Statements(
      assignment("val$x", objectType("sample/Outer$١٢")),
      superCall(),
    ),
  );
  declaration.setFormalParameters(
    new FormalParameter(PrimitiveType.TYPE_INT, "captured"),
  );
  body.setMethodDeclarations(new DefaultList([declaration]));

  body.accept(new InitInnerClassVisitor());

  assert.equal(declaration.getFormalParameters(), null);
  assert.equal((declaration.getFlags() & DeclarationFlag.ANONYMOUS) !== 0, true);
});

test("InitInnerClassVisitor preserves Java cast, null, range, and partial-mutation failures", () => {
  const visitor = new InitInnerClassVisitor();
  assert.equal(
    errorName(() =>
      new BodyDeclaration("sample/Plain", null as never).accept(visitor),
    ),
    "ClassCastException",
  );

  const nullBodyVisitor = new ExposedInitInnerClassVisitor();
  nullBodyVisitor.seedState();
  assert.equal(
    errorName(() => nullBodyVisitor.visitBodyDeclaration(null as never)),
    "NullPointerException",
  );
  assert.equal(nullBodyVisitor.getOuterTypeFieldName(), null);
  assert.equal(nullBodyVisitor.getSyntheticInnerFieldNames().isEmpty(), true);
  assert.equal(
    errorName(() =>
      new ConstructorDeclaration(0, null, "()V", null).accept(visitor),
    ),
    "ClassCastException",
  );

  const owner = classFile("sample/Owner");
  const nullBody = new ClassFileBodyDeclaration(owner, null, null, null);
  const nullStatements = constructor(nullBody, owner, null);
  assert.equal(
    errorName(() => nullStatements.accept(new InitInnerClassVisitor())),
    "NullPointerException",
  );

  const nullListBody = new ClassFileBodyDeclaration(owner, null, null, null);
  const nullList = constructor(
    nullListBody,
    owner,
    new Statements(
      assignment("this$0", objectType("sample/Owner"), objectType("sample/Outer")),
      superCall(),
    ),
  );
  const nullListParameters = new FormalParameters(
    new FormalParameter(objectType("sample/Outer"), "outer"),
  );
  Object.defineProperty(nullListParameters, "getList", {
    value: () => null,
  });
  nullList.setFormalParameters(nullListParameters);
  assert.equal(
    errorName(() => nullList.accept(new InitInnerClassVisitor())),
    "NullPointerException",
  );

  const outer = classFile("sample/Outer");
  const rangedOwner = classFile("sample/Outer$Inner", outer);
  const rangedBody = new ClassFileBodyDeclaration(rangedOwner, null, null, null);
  const ranged = constructor(
    rangedBody,
    rangedOwner,
    new Statements(
      assignment("this$0", objectType("sample/Outer$Inner"), objectType("sample/Outer")),
      assignment("val$a", objectType("sample/Outer$Inner")),
      assignment("val$b", objectType("sample/Outer$Inner")),
      superCall(),
    ),
  );
  ranged.setFormalParameters(
    new FormalParameters(new FormalParameter(objectType("sample/Outer"), "outer")),
  );
  assert.equal(
    errorName(() => ranged.accept(new InitInnerClassVisitor())),
    "IndexOutOfBoundsException",
  );
  const rangedParameters = ranged.getFormalParameters();
  assert.ok(rangedParameters instanceof FormalParameters);
  assert.equal(rangedParameters.size(), 0);

  const malformedOwner = classFile("sample/Outer$", outer);
  const malformedBody = new ClassFileBodyDeclaration(
    malformedOwner,
    null,
    null,
    null,
  );
  const malformedStatements = new Statements(
    assignment("this$0", objectType("sample/Outer$"), objectType("sample/Outer")),
    superCall(),
  );
  const malformed = constructor(
    malformedBody,
    malformedOwner,
    malformedStatements,
  );
  malformed.setFormalParameters(
    new FormalParameters(new FormalParameter(objectType("sample/Outer"), "outer")),
  );
  assert.equal(
    errorName(() => malformed.accept(new InitInnerClassVisitor())),
    "StringIndexOutOfBoundsException",
  );
  assert.equal(malformedStatements.size(), 1);
  const malformedParameters = malformed.getFormalParameters();
  assert.ok(malformedParameters instanceof FormalParameters);
  assert.equal(malformedParameters.size(), 0);

  const orderedOuter = classFile("sample/OrderedOuter");
  const orderedOwner = classFile("sample/OrderedOuter$Inner", orderedOuter);
  const orderedBody = new ClassFileBodyDeclaration(
    orderedOwner,
    null,
    null,
    null,
  );
  const orderedType = objectType("sample/OrderedOuter$Inner");
  const orderedConstructor = constructor(
    orderedBody,
    orderedOwner,
    new Statements(
      assignment("this$0", orderedType, objectType("sample/OrderedOuter")),
      superCall(),
    ),
  );
  orderedConstructor.setFormalParameters(
    new FormalParameters(
      new FormalParameter(objectType("sample/OrderedOuter"), "outer"),
    ),
  );
  let lineNumberRead = false;
  const qualifier = new ThisExpression(orderedType);
  Object.defineProperty(qualifier, "getLineNumber", {
    value: () => {
      lineNumberRead = true;
      return 17;
    },
  });
  const orderedReference = new FieldReferenceExpression(
    null as never,
    qualifier,
    orderedOwner.getInternalTypeName()!,
    "this$0",
    objectType("sample/OrderedOuter").getDescriptor(),
  );
  const orderedMethod = method(
    orderedBody,
    orderedOwner,
    new Statements(new ExpressionStatement(orderedReference)),
  );
  orderedBody.setMethodDeclarations(
    new DefaultList([orderedConstructor, orderedMethod]),
  );
  assert.equal(
    errorName(() => orderedBody.accept(new InitInnerClassVisitor())),
    "NullPointerException",
  );
  assert.equal(lineNumberRead, true);
});

test("InitInnerClassVisitor rewrites references owned by nested inner bodies", () => {
  const outerClass = classFile("sample/Outer");
  const currentClass = classFile("sample/Outer$Current", outerClass);
  const nestedClass = classFile("sample/Outer$Current$Nested", currentClass);
  const outerBody = new ClassFileBodyDeclaration(outerClass, null, null, null);
  const currentBody = new ClassFileBodyDeclaration(
    currentClass,
    null,
    null,
    outerBody,
  );
  const nestedBody = new ClassFileBodyDeclaration(
    nestedClass,
    null,
    null,
    currentBody,
  );
  currentBody.setInnerTypeDeclarations(
    new DefaultList([
      new ClassFileClassDeclaration(
        null,
        0,
        nestedClass.getInternalTypeName(),
        "Nested",
        null,
        objectType("java/lang/Object"),
        null,
        nestedBody,
      ),
    ]),
  );

  const currentType = objectType("sample/Outer$Current");
  const outerType = objectType("sample/Outer");
  const constructorDeclaration = constructor(
    currentBody,
    currentClass,
    new Statements(
      assignment("this$0", currentType, outerType),
      superCall(),
    ),
  );
  constructorDeclaration.setFormalParameters(
    new FormalParameters(new FormalParameter(outerType, "outer")),
  );
  const nestedReference = new FieldReferenceExpression(
    12,
    currentType,
    null as unknown as Expression,
    nestedClass.getInternalTypeName()!,
    "this$1",
    currentType.getDescriptor(),
  );
  const methodDeclaration = method(
    currentBody,
    currentClass,
    new Statements(new ExpressionStatement(nestedReference)),
  );
  currentBody.setMethodDeclarations(
    new DefaultList([constructorDeclaration, methodDeclaration]),
  );

  currentBody.accept(new InitInnerClassVisitor());

  assert.equal(nestedReference.getName(), "this");
  assert.ok(nestedReference.getExpression() instanceof ObjectTypeReferenceExpression);
  assert.equal(nestedReference.getExpression().getLineNumber(), 12);
});
