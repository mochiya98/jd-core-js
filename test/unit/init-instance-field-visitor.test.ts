import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { InitInstanceFieldVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInstanceFieldVisitor.ts";

class PlainClassFileMemberField extends FieldDeclaration {
  public getFirstLineNumber(): number {
    return 0;
  }
}

function classFile(internalTypeName: string): ClassFile {
  return new ClassFile(52, 0, 0, internalTypeName, "java/lang/Object", null, null, null, null);
}

function constructor(
  body: ClassFileBodyDeclaration,
  owner: ClassFile,
  statements: Statements,
): ClassFileConstructorDeclaration {
  const declaration = new ClassFileConstructorDeclaration(
    body,
    owner,
    new Method(0, "<init>", "()V", null, null),
    null,
    null,
    null,
    null,
    new Map(),
    new Map(),
    20,
  );
  declaration.setStatements(statements);
  return declaration;
}

test("InitInstanceFieldVisitor transfers a common constructor field assignment", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const declarator = new FieldDeclarator("value");
  const field = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, declarator);
  const superCall = new ExpressionStatement(
    new ClassFileSuperConstructorInvocationExpression(
      20,
      ObjectType.TYPE_OBJECT,
      "()V",
      null,
      null,
    ),
  );
  const initializer = new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 7);
  const fieldReference = new FieldReferenceExpression(
    10,
    PrimitiveType.TYPE_INT,
    new ThisExpression(10, ObjectType.TYPE_OBJECT),
    "sample/Owner",
    "value",
    "I",
  );
  const assignment = new ExpressionStatement(
    new BinaryOperatorExpression(
      10,
      PrimitiveType.TYPE_INT,
      fieldReference,
      "=",
      initializer,
      16,
    ),
  );
  const statements = new Statements(superCall, assignment);
  const constructorDeclaration = constructor(body, owner, statements);
  body.setFieldDeclarations(new DefaultList<ClassFileFieldDeclaration | null>(field));
  body.setMethodDeclarations(new DefaultList<ClassFileConstructorDeclaration | null>(constructorDeclaration));

  new InitInstanceFieldVisitor().visitBodyDeclaration(body);

  const variableInitializer = declarator.getVariableInitializer();
  assert.ok(variableInitializer instanceof ExpressionVariableInitializer);
  assert.equal(variableInitializer.getExpression(), initializer);
  assert.equal(field.getFirstLineNumber(), 10);
  assert.equal(constructorDeclaration.getStatements(), statements);
  assert.equal(statements.size(), 1);
  assert.equal(statements.get(0), superCall);
  assert.equal(constructorDeclaration.getFirstLineNumber(), 0);
});


function superStatement(lineNumber: number, descriptor = "()V"): ExpressionStatement {
  return new ExpressionStatement(
    new ClassFileSuperConstructorInvocationExpression(
      lineNumber,
      ObjectType.TYPE_OBJECT,
      descriptor,
      null,
      null,
    ),
  );
}

function thisStatement(lineNumber: number): ExpressionStatement {
  return new ExpressionStatement(
    new ClassFileConstructorInvocationExpression(
      lineNumber,
      ObjectType.TYPE_OBJECT,
      "()V",
      null,
      null,
    ),
  );
}

function assignment(
  owner: string,
  name: string,
  lineNumber: number,
  right: IntegerConstantExpression | LocalVariableReferenceExpression | NewExpression,
  receiver: Expression = new ThisExpression(lineNumber, ObjectType.TYPE_OBJECT),
): ExpressionStatement {
  return new ExpressionStatement(
    new BinaryOperatorExpression(
      lineNumber,
      PrimitiveType.TYPE_INT,
      new FieldReferenceExpression(
        lineNumber,
        PrimitiveType.TYPE_INT,
        receiver,
        owner,
        name,
        "I",
      ),
      "=",
      right,
      16,
    ),
  );
}

function install(
  body: ClassFileBodyDeclaration,
  fields: Iterable<ClassFileFieldDeclaration | null>,
  constructors: Iterable<ClassFileConstructorDeclaration | null>,
): void {
  body.setFieldDeclarations(
    new DefaultList<ClassFileFieldDeclaration | null>(fields),
  );
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorDeclaration | null>(constructors),
  );
}

function initializerExpression(declarator: FieldDeclarator): unknown {
  const initializer = declarator.getVariableInitializer();
  return initializer instanceof ExpressionVariableInitializer
    ? initializer.getExpression()
    : null;
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("InitInstanceFieldVisitor keeps only the common line/name prefix and ignores later-constructor RHS and receiver identity", () => {
  const owner = classFile("sample/Common");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const firstDeclarator = new FieldDeclarator("first");
  const secondDeclarator = new FieldDeclarator("second");
  const firstField = new ClassFileFieldDeclaration(
    0,
    PrimitiveType.TYPE_INT,
    firstDeclarator,
  );
  const secondField = new ClassFileFieldDeclaration(
    0,
    PrimitiveType.TYPE_INT,
    secondDeclarator,
  );
  const firstValue = new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 1);
  const firstConstructorSecondValue = new IntegerConstantExpression(
    11,
    PrimitiveType.TYPE_INT,
    2,
  );
  const secondConstructorFirstValue = new IntegerConstantExpression(
    10,
    PrimitiveType.TYPE_INT,
    99,
  );
  const firstStatements = new Statements(
    superStatement(30),
    assignment("sample/Common", "first", 10, firstValue),
    assignment("sample/Common", "second", 11, firstConstructorSecondValue),
  );
  const secondStatements = new Statements(
    superStatement(31),
    assignment(
      "sample/Common",
      "first",
      10,
      secondConstructorFirstValue,
      NoExpression.NO_EXPRESSION,
    ),
    assignment(
      "sample/Common",
      "second",
      12,
      new IntegerConstantExpression(12, PrimitiveType.TYPE_INT, 3),
    ),
  );
  const firstConstructor = constructor(body, owner, firstStatements);
  const secondConstructor = constructor(body, owner, secondStatements);
  install(body, [firstField, secondField], [firstConstructor, secondConstructor]);

  new InitInstanceFieldVisitor().visitBodyDeclaration(body);

  assert.equal(initializerExpression(firstDeclarator), firstValue);
  assert.equal(secondDeclarator.getVariableInitializer(), null);
  assert.equal(firstStatements.size(), 2);
  assert.equal(firstStatements.get(1).getExpression().getRightExpression(), firstConstructorSecondValue);
  assert.equal(secondStatements.size(), 2);
  assert.equal(secondStatements.get(1).getExpression().getRightExpression().getLineNumber(), 12);
  assert.notEqual(initializerExpression(firstDeclarator), secondConstructorFirstValue);
});

test("InitInstanceFieldVisitor stops on local-dependent initializers and traverses only new-expression parameters", () => {
  const owner = classFile("sample/LocalGate");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const safeDeclarator = new FieldDeclarator("safe");
  const blockedDeclarator = new FieldDeclarator("blocked");
  const safeField = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, safeDeclarator);
  const blockedField = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, blockedDeclarator);

  const safeNew = new NewExpression(10, ObjectType.TYPE_OBJECT, "()V");
  safeNew.setParameters(
    new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 1),
  );
  const blockedNew = new NewExpression(11, ObjectType.TYPE_OBJECT, "(I)V");
  blockedNew.setParameters(
    new LocalVariableReferenceExpression(11, PrimitiveType.TYPE_INT, "local"),
  );
  const statements = new Statements(
    superStatement(30),
    assignment("sample/LocalGate", "safe", 10, safeNew),
    assignment("sample/LocalGate", "blocked", 11, blockedNew),
  );
  const declaration = constructor(body, owner, statements);
  install(body, [safeField, blockedField], [declaration]);

  new InitInstanceFieldVisitor().visitBodyDeclaration(body);

  assert.equal(initializerExpression(safeDeclarator), safeNew);
  assert.equal(blockedDeclarator.getVariableInitializer(), null);
  assert.equal(statements.size(), 2);
  assert.equal(statements.get(1).getExpression().getRightExpression(), blockedNew);
});

test("InitInstanceFieldVisitor preserves the Java line filter and first-constructor receiver/owner gates", () => {
  const lineOwner = classFile("sample/LineGate");
  const lineBody = new ClassFileBodyDeclaration(lineOwner, null, null, null);
  const lineDeclarator = new FieldDeclarator("value");
  const lineField = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, lineDeclarator);
  const lineStatements = new Statements(
    superStatement(5, "(I)V"),
    assignment(
      "sample/LineGate",
      "value",
      10,
      new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 1),
    ),
  );
  install(lineBody, [lineField], [constructor(lineBody, lineOwner, lineStatements)]);
  new InitInstanceFieldVisitor().visitBodyDeclaration(lineBody);
  assert.equal(lineDeclarator.getVariableInitializer(), null);
  assert.equal(lineStatements.size(), 2);

  const receiverOwner = classFile("sample/ReceiverGate");
  const receiverBody = new ClassFileBodyDeclaration(receiverOwner, null, null, null);
  const receiverDeclarator = new FieldDeclarator("value");
  const receiverField = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, receiverDeclarator);
  const receiverStatements = new Statements(
    superStatement(30),
    assignment(
      "sample/ReceiverGate",
      "value",
      10,
      new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 2),
      NoExpression.NO_EXPRESSION,
    ),
  );
  install(
    receiverBody,
    [receiverField],
    [constructor(receiverBody, receiverOwner, receiverStatements)],
  );
  new InitInstanceFieldVisitor().visitBodyDeclaration(receiverBody);
  assert.equal(receiverDeclarator.getVariableInitializer(), null);
  assert.equal(receiverStatements.size(), 2);

  const otherOwner = classFile("sample/OwnerGate");
  const otherBody = new ClassFileBodyDeclaration(otherOwner, null, null, null);
  const otherDeclarator = new FieldDeclarator("value");
  const otherField = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, otherDeclarator);
  const otherStatements = new Statements(
    superStatement(30),
    assignment(
      "sample/Other",
      "value",
      10,
      new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 3),
    ),
  );
  install(otherBody, [otherField], [constructor(otherBody, otherOwner, otherStatements)]);
  new InitInstanceFieldVisitor().visitBodyDeclaration(otherBody);
  assert.equal(otherDeclarator.getVariableInitializer(), null);
  assert.equal(otherStatements.size(), 2);
});

test("InitInstanceFieldVisitor ignores static fields and constructors chained through this", () => {
  const owner = classFile("sample/Chained");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const declarator = new FieldDeclarator("value");
  const staticField = new ClassFileFieldDeclaration(
    DeclarationFlag.STATIC,
    PrimitiveType.TYPE_INT,
    declarator,
  );
  const statements = new Statements(
    thisStatement(20),
    assignment(
      "sample/Chained",
      "value",
      10,
      new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 1),
    ),
    superStatement(30),
  );
  install(body, [staticField], [constructor(body, owner, statements)]);

  new InitInstanceFieldVisitor().visitBodyDeclaration(body);

  assert.equal(declarator.getVariableInitializer(), null);
  assert.equal(statements.size(), 3);
});

test("InitInstanceFieldVisitor removes recognized assignments even when no matching field declarator exists", () => {
  const owner = classFile("sample/MissingField");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const superCall = superStatement(30);
  const statements = new Statements(
    superCall,
    assignment(
      "sample/MissingField",
      "missing",
      10,
      new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 1),
    ),
  );
  const declaration = constructor(body, owner, statements);
  install(body, [], [declaration]);

  new InitInstanceFieldVisitor().visitBodyDeclaration(body);

  assert.equal(statements.size(), 1);
  assert.equal(statements.get(0), superCall);
  assert.equal(declaration.getFirstLineNumber(), 0);
});

test("InitInstanceFieldVisitor preserves Java cast failures and initializer-before-field-cast mutation timing", () => {
  const visitor = new InitInstanceFieldVisitor();
  assertJavaError(
    () => visitor.visitBodyDeclaration(new (class extends FieldDeclaration {
      public constructor() {
        super(null, 0, PrimitiveType.TYPE_INT, new FieldDeclarator("x"));
      }
    })() as unknown as ClassFileBodyDeclaration),
    "ClassCastException",
  );

  const owner = classFile("sample/Cast");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const declarator = new FieldDeclarator("value");
  const plainField = new PlainClassFileMemberField(
    null,
    0,
    PrimitiveType.TYPE_INT,
    declarator,
  );
  const statements = new Statements(
    superStatement(30),
    assignment(
      "sample/Cast",
      "value",
      10,
      new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 1),
    ),
  );
  body.setFieldDeclarations(
    new DefaultList([plainField]) as unknown as DefaultList<
      ClassFileFieldDeclaration | null
    >,
  );
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorDeclaration | null>(
      constructor(body, owner, statements),
    ),
  );

  assertJavaError(() => visitor.visitBodyDeclaration(body), "ClassCastException");
  assert.ok(declarator.getVariableInitializer() instanceof ExpressionVariableInitializer);
  assert.equal(statements.size(), 2);
});
