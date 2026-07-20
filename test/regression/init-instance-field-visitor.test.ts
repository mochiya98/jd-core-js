import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { InitInstanceFieldVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInstanceFieldVisitor.ts";

function javaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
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

function superStatement(lineNumber = 30): ExpressionStatement {
  return new ExpressionStatement(
    new ClassFileSuperConstructorInvocationExpression(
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
  right: Expression,
): ExpressionStatement {
  return new ExpressionStatement(
    new BinaryOperatorExpression(
      10,
      PrimitiveType.TYPE_INT,
      new FieldReferenceExpression(
        10,
        PrimitiveType.TYPE_INT,
        new ThisExpression(10, ObjectType.TYPE_OBJECT),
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

test("InitInstanceFieldVisitor reports Java NullPointerException for a null statement expression during constructor search", () => {
  const owner = classFile("sample/NullStatement");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const statement = superStatement();
  (statement as unknown as { getExpression(): Expression | null }).getExpression = () => null;
  const statements = new Statements(statement);
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorDeclaration | null>(
      constructor(body, owner, statements),
    ),
  );

  javaError(
    () => new InitInstanceFieldVisitor().visitBodyDeclaration(body),
    "NullPointerException",
  );
  assert.equal(statements.size(), 1);
});

test("InitInstanceFieldVisitor preserves Java null-name failure timing in later-constructor prefix matching", () => {
  const owner = classFile("sample/NullName");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const value = new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 1);
  const firstStatements = new Statements(
    superStatement(),
    assignment("sample/NullName", null as unknown as string, value),
  );
  const secondStatements = new Statements(
    superStatement(31),
    assignment("sample/NullName", null as unknown as string, value),
  );
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorDeclaration | null>([
      constructor(body, owner, firstStatements),
      constructor(body, owner, secondStatements),
    ]),
  );

  javaError(
    () => new InitInstanceFieldVisitor().visitBodyDeclaration(body),
    "NullPointerException",
  );
  assert.equal(firstStatements.size(), 2);
  assert.equal(secondStatements.size(), 2);
});

test("InitInstanceFieldVisitor retains initializer mutation before a null right-expression line lookup fails", () => {
  const owner = classFile("sample/NullRight");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const declarator = new FieldDeclarator("value");
  const field = new ClassFileFieldDeclaration(
    0,
    PrimitiveType.TYPE_INT,
    declarator,
  );
  const value = new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 1);
  const statement = assignment("sample/NullRight", "value", value);
  const binary = statement.getExpression();
  assert.ok(binary instanceof BinaryOperatorExpression);
  let rightReads = 0;
  binary.getRightExpression = () => {
    rightReads++;
    return rightReads === 1 ? value : null as unknown as Expression;
  };
  const statements = new Statements(superStatement(), statement);
  body.setFieldDeclarations(
    new DefaultList<ClassFileFieldDeclaration | null>(field),
  );
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorDeclaration | null>(
      constructor(body, owner, statements),
    ),
  );

  javaError(
    () => new InitInstanceFieldVisitor().visitBodyDeclaration(body),
    "NullPointerException",
  );
  const initializer = declarator.getVariableInitializer();
  assert.ok(initializer instanceof ExpressionVariableInitializer);
  assert.equal(initializer.getExpression(), null);
  assert.equal(statements.size(), 2);
});
