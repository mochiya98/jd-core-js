import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ConstructorDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileAnnotationDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileAnnotationDeclaration.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileEnumDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import { ClassFileInterfaceDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileInterfaceDeclaration.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { RemoveDefaultConstructorVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/RemoveDefaultConstructorVisitor.ts";

class PlainConstructorDeclaration extends ConstructorDeclaration {
  public getFirstLineNumber(): number {
    return 0;
  }
}

function javaErrorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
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

function body(internalTypeName: string): {
  readonly owner: ClassFile;
  readonly declaration: ClassFileBodyDeclaration;
} {
  const owner = classFile(internalTypeName);
  return {
    owner,
    declaration: new ClassFileBodyDeclaration(owner, null, null, null),
  };
}

function constructorDeclaration(
  declarationBody: ClassFileBodyDeclaration,
  owner: ClassFile,
  flags: number,
  statements: Statements | null,
  formalParameters: FormalParameters | null = null,
): ClassFileConstructorDeclaration {
  const declaration = new ClassFileConstructorDeclaration(
    declarationBody,
    owner,
    new Method(flags, "<init>", "()V", null, null),
    null,
    null,
    null,
    null,
    null,
    null,
    1,
  );
  declaration.setStatements(statements);
  declaration.setFormalParameters(formalParameters);
  return declaration;
}

function superStatement(
  parameters: BaseExpression | null = null,
  descriptor = "()V",
): ExpressionStatement {
  return new ExpressionStatement(
    new ClassFileSuperConstructorInvocationExpression(
      1,
      ObjectType.TYPE_OBJECT,
      descriptor,
      null,
      parameters,
    ),
  );
}

function valueStatement(value: number): ExpressionStatement {
  return new ExpressionStatement(
    new IntegerConstantExpression(1, PrimitiveType.TYPE_INT, value),
  );
}

function installMethods(
  declarationBody: ClassFileBodyDeclaration,
  methods: Iterable<ClassFileConstructorOrMethodDeclaration | null>,
): DefaultList<ClassFileConstructorOrMethodDeclaration | null> {
  const list = new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(
    methods,
  );
  declarationBody.setMethodDeclarations(list);
  return list;
}

test("RemoveDefaultConstructorVisitor removes the sole empty default constructor", () => {
  const { owner, declaration } = body("sample/Owner");
  const statements = new Statements(superStatement());
  const constructor = constructorDeclaration(
    declaration,
    owner,
    0,
    statements,
  );
  const methods = installMethods(declaration, [constructor]);

  new RemoveDefaultConstructorVisitor().visitBodyDeclaration(declaration);

  assert.equal(declaration.getMethodDeclarations(), methods);
  assert.equal(methods.size(), 0);
  assert.equal(statements.size(), 0);
});

test("RemoveDefaultConstructorVisitor preserves source gates and partial statement mutation", () => {
  const parameterized = body("sample/Parameterized");
  const parameterExpression = new IntegerConstantExpression(
    1,
    PrimitiveType.TYPE_INT,
    1,
  );
  const parameterizedStatements = new Statements(
    superStatement(parameterExpression, "()V"),
  );
  const parameterizedConstructor = constructorDeclaration(
    parameterized.declaration,
    parameterized.owner,
    0,
    parameterizedStatements,
  );
  const parameterizedMethods = installMethods(parameterized.declaration, [
    parameterizedConstructor,
  ]);

  new RemoveDefaultConstructorVisitor().visitBodyDeclaration(
    parameterized.declaration,
  );

  assert.equal(parameterizedMethods.size(), 1);
  assert.equal(parameterizedStatements.size(), 1);

  const formal = body("sample/Formal");
  const formalStatements = new Statements(
    superStatement(new Expressions(), "(I)V"),
  );
  const formalParameters = new FormalParameters(
    new FormalParameter(PrimitiveType.TYPE_INT, "value"),
  );
  const formalConstructor = constructorDeclaration(
    formal.declaration,
    formal.owner,
    0,
    formalStatements,
    formalParameters,
  );
  const formalMethods = installMethods(formal.declaration, [formalConstructor]);

  new RemoveDefaultConstructorVisitor().visitBodyDeclaration(formal.declaration);

  assert.equal(formalStatements.size(), 0);
  assert.equal(formalMethods.size(), 1);
  assert.equal(formalMethods.get(0), formalConstructor);

  const multiple = body("sample/Multiple");
  const firstStatements = new Statements(superStatement());
  const secondStatements = new Statements(superStatement());
  const first = constructorDeclaration(
    multiple.declaration,
    multiple.owner,
    0,
    firstStatements,
  );
  const second = constructorDeclaration(
    multiple.declaration,
    multiple.owner,
    0,
    secondStatements,
  );
  const multipleMethods = installMethods(multiple.declaration, [first, second]);

  new RemoveDefaultConstructorVisitor().visitBodyDeclaration(
    multiple.declaration,
  );

  assert.equal(firstStatements.size(), 0);
  assert.equal(secondStatements.size(), 0);
  assert.equal(multipleMethods.size(), 2);
  assert.equal(multipleMethods.get(0), first);
  assert.equal(multipleMethods.get(1), second);
});

test("RemoveDefaultConstructorVisitor ignores abstract constructors without casting or counting them", () => {
  const { owner, declaration } = body("sample/AbstractGate");
  const abstractConstructor = new PlainConstructorDeclaration(
    DeclarationFlag.ABSTRACT,
    null,
    "()V",
    null,
  );
  const concreteStatements = new Statements(superStatement());
  const concreteConstructor = constructorDeclaration(
    declaration,
    owner,
    0,
    concreteStatements,
  );
  const methods = installMethods(declaration, [
    abstractConstructor as unknown as ClassFileConstructorOrMethodDeclaration,
    concreteConstructor,
  ]);

  new RemoveDefaultConstructorVisitor().visitBodyDeclaration(declaration);

  assert.equal(methods.size(), 1);
  assert.equal(methods.get(0), abstractConstructor);
  assert.equal(concreteStatements.size(), 0);
});

test("RemoveDefaultConstructorVisitor removes anonymous super calls regardless of arguments", () => {
  const { owner, declaration } = body("sample/Anonymous");
  const statements = new Statements(
    superStatement(
      new IntegerConstantExpression(1, PrimitiveType.TYPE_INT, 1),
      "(I)V",
    ),
  );
  const constructor = constructorDeclaration(
    declaration,
    owner,
    DeclarationFlag.ANONYMOUS,
    statements,
  );
  const methods = installMethods(declaration, [constructor]);

  new RemoveDefaultConstructorVisitor().visitBodyDeclaration(declaration);

  assert.equal(statements.size(), 0);
  assert.equal(methods.size(), 0);
});

test("RemoveDefaultConstructorVisitor removes only the first qualifying super statement in source order", () => {
  const { owner, declaration } = body("sample/Scan");
  const before = valueStatement(1);
  const removed = superStatement();
  const after = valueStatement(2);
  const statements = new Statements(before, removed, after);
  const constructor = constructorDeclaration(
    declaration,
    owner,
    0,
    statements,
  );
  const methods = installMethods(declaration, [constructor]);

  new RemoveDefaultConstructorVisitor().visitBodyDeclaration(declaration);

  assert.equal(methods.size(), 1);
  assert.equal(statements.size(), 2);
  assert.equal(statements.get(0), before);
  assert.equal(statements.get(1), after);
});

test("RemoveDefaultConstructorVisitor traverses annotation, class, enum, and interface bodies", () => {
  const visitor = new RemoveDefaultConstructorVisitor();

  const annotation = body("sample/Annotation");
  installMethods(annotation.declaration, [
    constructorDeclaration(
      annotation.declaration,
      annotation.owner,
      0,
      new Statements(superStatement()),
    ),
  ]);
  new ClassFileAnnotationDeclaration(
    null,
    0,
    "sample/Annotation",
    "Annotation",
    annotation.declaration,
  ).accept(visitor);

  const classValue = body("sample/Class");
  installMethods(classValue.declaration, [
    constructorDeclaration(
      classValue.declaration,
      classValue.owner,
      0,
      new Statements(superStatement()),
    ),
  ]);
  new ClassFileClassDeclaration(
    null,
    0,
    "sample/Class",
    "Class",
    null,
    null,
    null,
    classValue.declaration,
  ).accept(visitor);

  const enumValue = body("sample/Enum");
  installMethods(enumValue.declaration, [
    constructorDeclaration(
      enumValue.declaration,
      enumValue.owner,
      0,
      new Statements(superStatement()),
    ),
  ]);
  new ClassFileEnumDeclaration(
    null,
    0,
    "sample/Enum",
    "Enum",
    null,
    enumValue.declaration,
  ).accept(visitor);

  const interfaceValue = body("sample/Interface");
  installMethods(interfaceValue.declaration, [
    constructorDeclaration(
      interfaceValue.declaration,
      interfaceValue.owner,
      0,
      new Statements(superStatement()),
    ),
  ]);
  new ClassFileInterfaceDeclaration(
    null,
    0,
    "sample/Interface",
    "Interface",
    null,
    null,
    interfaceValue.declaration,
  ).accept(visitor);

  assert.equal(annotation.declaration.getMethodDeclarations()?.size(), 0);
  assert.equal(classValue.declaration.getMethodDeclarations()?.size(), 0);
  assert.equal(enumValue.declaration.getMethodDeclarations()?.size(), 0);
  assert.equal(interfaceValue.declaration.getMethodDeclarations()?.size(), 0);
});

test("RemoveDefaultConstructorVisitor preserves Java cast and failure-visible mutation timing", () => {
  const visitor = new RemoveDefaultConstructorVisitor();

  assert.equal(
    javaErrorName(() =>
      visitor.visitBodyDeclaration(
        new BodyDeclaration("sample/Plain", null as never),
      ),
    ),
    "ClassCastException",
  );
  assert.equal(
    javaErrorName(() => visitor.visitBodyDeclaration(null as never)),
    "NullPointerException",
  );

  const partial = body("sample/Partial");
  const validStatements = new Statements(superStatement());
  const valid = constructorDeclaration(
    partial.declaration,
    partial.owner,
    0,
    validStatements,
  );
  const invalid = new PlainConstructorDeclaration(0, null, "()V", null);
  const methods = installMethods(partial.declaration, [
    valid,
    invalid as unknown as ClassFileConstructorOrMethodDeclaration,
  ]);

  assert.equal(
    javaErrorName(() => visitor.visitBodyDeclaration(partial.declaration)),
    "ClassCastException",
  );
  assert.equal(validStatements.size(), 0);
  assert.equal(methods.size(), 2);
  assert.equal(methods.get(0), valid);
});
