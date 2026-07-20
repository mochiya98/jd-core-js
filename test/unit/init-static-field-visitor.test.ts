import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { StaticInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileStaticInitializerDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileStaticInitializerDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { InitStaticFieldVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitStaticFieldVisitor.ts";

class PlainClassFileMemberField extends FieldDeclaration {
  public getFirstLineNumber(): number {
    return 0;
  }
}

class ExposedInitStaticFieldVisitor extends InitStaticFieldVisitor {
  public apply(
    owner: string,
    field: FieldDeclarator,
    statement: Statement,
  ): boolean {
    this.internalTypeName = owner;
    this.fields.clear();
    this.fields.set(field.getName(), field);
    return this.setStaticFieldInitializer(statement);
  }
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

function classFile(internalTypeName: string): ClassFile {
  return new ClassFile(
    52,
    0,
    0,
    internalTypeName,
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
}

function body(owner: ClassFile): ClassFileBodyDeclaration {
  return new ClassFileBodyDeclaration(owner, null, null, null);
}

function staticInitializer(
  declarationBody: ClassFileBodyDeclaration,
  owner: ClassFile,
  statements: Statement | Statements | null,
  firstLineNumber = 99,
): ClassFileStaticInitializerDeclaration {
  return new ClassFileStaticInitializerDeclaration(
    declarationBody,
    owner,
    new Method(DeclarationFlag.STATIC, "<clinit>", "()V", null, null),
    new Map([["T", PrimitiveType.TYPE_INT]]),
    new Map([["T", PrimitiveType.TYPE_INT]]),
    firstLineNumber,
    statements,
  );
}

function assignment(
  owner: string,
  name: string,
  descriptor: string,
  rightExpression: Expression,
  fieldType = PrimitiveType.TYPE_INT,
): ExpressionStatement {
  const leftExpression = new FieldReferenceExpression(
    rightExpression.getLineNumber(),
    fieldType,
    NoExpression.NO_EXPRESSION,
    owner,
    name,
    descriptor,
  );
  return new ExpressionStatement(
    new BinaryOperatorExpression(
      rightExpression.getLineNumber(),
      fieldType,
      leftExpression,
      "=",
      rightExpression,
      16,
    ),
  );
}

function expressionStatement(lineNumber: number, value: number): ExpressionStatement {
  return new ExpressionStatement(
    new IntegerConstantExpression(lineNumber, PrimitiveType.TYPE_INT, value),
  );
}

function install(
  declarationBody: ClassFileBodyDeclaration,
  fields: Iterable<ClassFileFieldDeclaration | null>,
  methods: Iterable<ClassFileConstructorOrMethodDeclaration | null>,
): DefaultList<ClassFileConstructorOrMethodDeclaration | null> {
  declarationBody.setFieldDeclarations(new DefaultList(fields));
  const methodList = new DefaultList(methods);
  declarationBody.setMethodDeclarations(methodList);
  return methodList;
}

test("InitStaticFieldVisitor transfers safe static assignments and splits preceding statements without losing identity", () => {
  const owner = classFile("sample/Owner");
  const declarationBody = body(owner);
  const firstDeclarator = new FieldDeclarator("first");
  const blockedDeclarator = new FieldDeclarator("blocked");
  const firstField = new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    firstDeclarator,
  );
  const blockedField = new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    blockedDeclarator,
  );
  const prefixA = expressionStatement(10, 1);
  const prefixB = expressionStatement(11, 2);
  const initializerExpression = new IntegerConstantExpression(
    20,
    PrimitiveType.TYPE_INT,
    3,
  );
  const initializerStatement = assignment(
    "sample/Owner",
    "first",
    "I",
    initializerExpression,
  );
  const residual = expressionStatement(30, 4);
  const localReference = new LocalVariableReferenceExpression(
    40,
    PrimitiveType.TYPE_INT,
    "local",
  );
  const blockedStatement = assignment(
    "sample/Owner",
    "blocked",
    "I",
    localReference,
  );
  const statements = new Statements(
    prefixA,
    prefixB,
    initializerStatement,
    residual,
    blockedStatement,
  );
  const initializer = staticInitializer(declarationBody, owner, statements);
  const methods = install(declarationBody, [firstField, blockedField], [initializer]);

  const visitor = new InitStaticFieldVisitor();
  visitor.setInternalTypeName("sample/Owner");
  visitor.visitBodyDeclaration(declarationBody);

  const variableInitializer = firstDeclarator.getVariableInitializer();
  assert.ok(variableInitializer instanceof ExpressionVariableInitializer);
  assert.equal(variableInitializer.getExpression(), initializerExpression);
  assert.equal(firstField.getFirstLineNumber(), 20);
  assert.equal(blockedDeclarator.getVariableInitializer(), null);

  assert.equal(methods.size(), 2);
  assert.equal(methods.get(0), initializer);
  const splitInitializer = methods.get(1);
  assert.ok(splitInitializer instanceof ClassFileStaticInitializerDeclaration);
  assert.equal(splitInitializer.getBodyDeclaration(), initializer.getBodyDeclaration());
  assert.equal(splitInitializer.getClassFile(), initializer.getClassFile());
  assert.equal(splitInitializer.getMethod(), initializer.getMethod());
  assert.equal(splitInitializer.getBindings(), initializer.getBindings());
  assert.equal(splitInitializer.getTypeBounds(), initializer.getTypeBounds());
  assert.equal(splitInitializer.getFirstLineNumber(), 10);

  const splitStatements = splitInitializer.getStatements();
  assert.ok(splitStatements instanceof Statements);
  assert.notEqual(splitStatements, statements);
  assert.deepEqual([...splitStatements], [prefixA, prefixB]);
  assert.equal(initializer.getStatements(), statements);
  assert.deepEqual([...statements], [residual, blockedStatement]);
  assert.equal(initializer.getFirstLineNumber(), 30);
});

test("InitStaticFieldVisitor removes assertion scaffolding, scans past null bodies, and normalizes unknown residual lines", () => {
  const assertionOwner = classFile("sample/Assertions");
  const assertionBody = body(assertionOwner);
  const assertionField = new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_BOOLEAN,
    new FieldDeclarator("$assertionsDisabled"),
  );
  const assertionStatement = assignment(
    "sample/Assertions",
    "$assertionsDisabled",
    "Z",
    new IntegerConstantExpression(7, PrimitiveType.TYPE_INT, 1),
    PrimitiveType.TYPE_BOOLEAN,
  );
  const assertionInitializer = staticInitializer(
    assertionBody,
    assertionOwner,
    assertionStatement,
  );
  const assertionMethods = install(
    assertionBody,
    [assertionField],
    [assertionInitializer],
  );

  const assertionVisitor = new InitStaticFieldVisitor();
  assertionVisitor.setInternalTypeName("sample/Assertions");
  assertionVisitor.visitBodyDeclaration(assertionBody);
  assert.equal(assertionMethods.size(), 0);
  assert.equal(
    assertionField.getFieldDeclarators().getFirst().getVariableInitializer(),
    null,
  );

  const owner = classFile("sample/Owner");
  const declarationBody = body(owner);
  const field = new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("value"),
  );
  const emptyInitializer = staticInitializer(declarationBody, owner, null, 71);
  const residualStatement = new CommentStatement("residual");
  const residualInitializer = staticInitializer(
    declarationBody,
    owner,
    residualStatement,
    72,
  );
  const laterInitializer = staticInitializer(
    declarationBody,
    owner,
    assignment(
      "sample/Owner",
      "value",
      "I",
      new IntegerConstantExpression(80, PrimitiveType.TYPE_INT, 8),
    ),
    73,
  );
  const methods = install(
    declarationBody,
    [field],
    [emptyInitializer, residualInitializer, laterInitializer],
  );

  const visitor = new InitStaticFieldVisitor();
  visitor.setInternalTypeName("sample/Owner");
  visitor.visitBodyDeclaration(declarationBody);

  assert.deepEqual([...methods], [emptyInitializer, residualInitializer, laterInitializer]);
  assert.equal(residualInitializer.getFirstLineNumber(), 0);
  assert.equal(field.getFieldDeclarators().getFirst().getVariableInitializer(), null);
});

test("InitStaticFieldVisitor recurses into inner types with their internal names", () => {
  const outerClassFile = classFile("sample/Outer");
  const outerBody = body(outerClassFile);
  const innerClassFile = classFile("sample/Outer$Inner");
  const innerBody = body(innerClassFile);
  const innerDeclarator = new FieldDeclarator("value");
  const innerField = new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    innerDeclarator,
  );
  const innerInitializer = staticInitializer(
    innerBody,
    innerClassFile,
    assignment(
      "sample/Outer$Inner",
      "value",
      "I",
      new IntegerConstantExpression(15, PrimitiveType.TYPE_INT, 5),
    ),
  );
  install(innerBody, [innerField], [innerInitializer]);
  outerBody.setInnerTypeDeclarations(
    new DefaultList<ClassFileTypeDeclaration | null>([
      new ClassFileClassDeclaration(
        null,
        0,
        "sample/Outer$Inner",
        "Inner",
        null,
        null,
        null,
        innerBody,
      ),
    ]),
  );

  const visitor = new InitStaticFieldVisitor();
  visitor.setInternalTypeName("sample/Outer");
  visitor.visitBodyDeclaration(outerBody);

  const variableInitializer = innerDeclarator.getVariableInitializer();
  assert.ok(variableInitializer instanceof ExpressionVariableInitializer);
  assert.equal(variableInitializer.getLineNumber(), 15);
  assert.equal(innerBody.getMethodDeclarations()?.size(), 0);
});

test("InitStaticFieldVisitor retains a single split-prefix statement by identity", () => {
  const owner = classFile("sample/Single");
  const declarationBody = body(owner);
  const declarator = new FieldDeclarator("value");
  const field = new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    declarator,
  );
  const prefix = expressionStatement(12, 1);
  const initializerExpression = new IntegerConstantExpression(
    13,
    PrimitiveType.TYPE_INT,
    2,
  );
  const residual = expressionStatement(14, 3);
  const statements = new Statements(
    prefix,
    assignment("sample/Single", "value", "I", initializerExpression),
    residual,
  );
  const initializer = staticInitializer(declarationBody, owner, statements);
  const methods = install(declarationBody, [field], [initializer]);

  const visitor = new InitStaticFieldVisitor();
  visitor.setInternalTypeName("sample/Single");
  visitor.visitBodyDeclaration(declarationBody);

  const split = methods.get(1);
  assert.ok(split instanceof ClassFileStaticInitializerDeclaration);
  assert.equal(split.getStatements(), prefix);
  assert.equal(split.getFirstLineNumber(), 12);
  assert.equal(methods.get(0), initializer);
  assert.deepEqual([...statements], [residual]);
  assert.equal(initializer.getFirstLineNumber(), 14);
  const variableInitializer = declarator.getVariableInitializer();
  assert.ok(variableInitializer instanceof ExpressionVariableInitializer);
  assert.equal(variableInitializer.getExpression(), initializerExpression);
});

test("InitStaticFieldVisitor enforces every static-field transfer gate without mutation", () => {
  const visitor = new ExposedInitStaticFieldVisitor();
  const right = new IntegerConstantExpression(21, PrimitiveType.TYPE_INT, 1);

  const ownerDeclarator = new FieldDeclarator("value");
  new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    ownerDeclarator,
  );
  assert.equal(
    visitor.apply(
      "sample/Owner",
      ownerDeclarator,
      assignment("sample/Other", "value", "I", right),
    ),
    false,
  );
  assert.equal(ownerDeclarator.getVariableInitializer(), null);

  const nameDeclarator = new FieldDeclarator("value");
  new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    nameDeclarator,
  );
  assert.equal(
    visitor.apply(
      "sample/Owner",
      nameDeclarator,
      assignment("sample/Owner", "other", "I", right),
    ),
    false,
  );
  assert.equal(nameDeclarator.getVariableInitializer(), null);

  const descriptorDeclarator = new FieldDeclarator("value");
  new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    descriptorDeclarator,
  );
  assert.equal(
    visitor.apply(
      "sample/Owner",
      descriptorDeclarator,
      assignment("sample/Owner", "value", "J", right),
    ),
    false,
  );
  assert.equal(descriptorDeclarator.getVariableInitializer(), null);

  const instanceDeclarator = new FieldDeclarator("value");
  new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, instanceDeclarator);
  assert.equal(
    visitor.apply(
      "sample/Owner",
      instanceDeclarator,
      assignment("sample/Owner", "value", "I", right),
    ),
    false,
  );
  assert.equal(instanceDeclarator.getVariableInitializer(), null);

  const existingDeclarator = new FieldDeclarator("value");
  new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    existingDeclarator,
  );
  const existing = new ExpressionVariableInitializer(right);
  existingDeclarator.setVariableInitializer(existing);
  assert.equal(
    visitor.apply(
      "sample/Owner",
      existingDeclarator,
      assignment("sample/Owner", "value", "I", right),
    ),
    false,
  );
  assert.equal(existingDeclarator.getVariableInitializer(), existing);

  const localDeclarator = new FieldDeclarator("value");
  new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    localDeclarator,
  );
  assert.equal(
    visitor.apply(
      "sample/Owner",
      localDeclarator,
      assignment(
        "sample/Owner",
        "value",
        "I",
        new LocalVariableReferenceExpression(22, PrimitiveType.TYPE_INT, "local"),
      ),
    ),
    false,
  );
  assert.equal(localDeclarator.getVariableInitializer(), null);
});

test("InitStaticFieldVisitor preserves Java cast timing and source-ordered partial mutation", () => {
  const visitor = new InitStaticFieldVisitor();
  visitor.setInternalTypeName("sample/Owner");

  assertJavaError(
    () => visitor.visitAnnotationDeclaration(null as never),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitClassDeclaration(null as never),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitEnumDeclaration(null as never),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitInterfaceDeclaration(null as never),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitFieldDeclarator(null as never),
    "NullPointerException",
  );

  assertJavaError(
    () => visitor.visitBodyDeclaration(new BodyDeclaration("sample/Plain", null as never)),
    "ClassCastException",
  );
  assertJavaError(
    () => visitor.visitStaticInitializerDeclaration(
      new StaticInitializerDeclaration("()V", new CommentStatement("plain")),
    ),
    "ClassCastException",
  );

  const owner = classFile("sample/Owner");
  const declarationBody = body(owner);
  const declarator = new FieldDeclarator("value");
  const plainField = new PlainClassFileMemberField(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    declarator,
  );
  const initializerExpression = new IntegerConstantExpression(
    25,
    PrimitiveType.TYPE_INT,
    9,
  );
  const initializer = staticInitializer(
    declarationBody,
    owner,
    assignment("sample/Owner", "value", "I", initializerExpression),
  );
  declarationBody.setFieldDeclarations(
    new DefaultList([
      plainField as unknown as ClassFileFieldDeclaration,
    ]),
  );
  declarationBody.setMethodDeclarations(new DefaultList([initializer]));

  assertJavaError(
    () => visitor.visitBodyDeclaration(declarationBody),
    "ClassCastException",
  );
  const partialInitializer = declarator.getVariableInitializer();
  assert.ok(partialInitializer instanceof ExpressionVariableInitializer);
  assert.equal(partialInitializer.getExpression(), initializerExpression);
  assert.equal(initializer.getStatements()?.size(), 1);
});
