import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { LocalVariableDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { TypeDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/TypeDeclarationStatement.ts";
import { InnerObjectType, ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { ClassFileConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileNewExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import { InitInnerClassVisitor, UpdateNewExpressionVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInnerClassVisitor.ts";
import { TypeMaker, TypeTypes } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

const loader: Loader = {
  canLoad: () => false,
  load: () => null,
};

function classFile(
  name: string,
  superName = "java/lang/Object",
): ClassFile {
  return new ClassFile(52, 0, 0, name, superName, null, null, null, null);
}

function objectType(name: string): ObjectType {
  const simpleName = name.slice(name.lastIndexOf("/") + 1);
  return new ObjectType(name, name.replaceAll("/", "."), simpleName);
}

function localObjectType(name: string): ObjectType {
  return new ObjectType(name, null, name.slice(name.lastIndexOf("$") + 1));
}

function method(
  body: ClassFileBodyDeclaration,
  owner: ClassFile,
  statements: Statements,
  firstLineNumber = 1,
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
    firstLineNumber,
  );
  declaration.setStatements(statements);
  return declaration;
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
    null,
    null,
    1,
  );
  declaration.setStatements(statements);
  return declaration;
}

function namelessType(): ObjectType {
  return new ObjectType(
    "sample/Synthetic",
    null,
    null as unknown as string,
  );
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("UpdateNewExpressionVisitor retains the Java nested construction surface", () => {
  assert.equal(
    InitInnerClassVisitor.UpdateNewExpressionVisitor,
    UpdateNewExpressionVisitor,
  );
  assert.ok(new UpdateNewExpressionVisitor(new TypeMaker(loader)));
});

test("UpdateNewExpressionVisitor trims captured parameters and renames declarations final", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const anonymousBody = new ClassFileBodyDeclaration(
    classFile("sample/Owner$1"),
    null,
    null,
    body,
  );
  anonymousBody.setOuterTypeFieldName("this$0");
  anonymousBody.setSyntheticInnerFieldNames(new DefaultList("val$x"));

  const localVariable = new PrimitiveLocalVariable(
    1,
    0,
    PrimitiveType.TYPE_INT,
    "captured0",
  );
  const localReference = new ClassFileLocalVariableReferenceExpression(
    12,
    0,
    localVariable,
  );
  const parameters = new Expressions(
    new ThisExpression(11, objectType("sample/Owner")),
    new CastExpression(12, PrimitiveType.TYPE_INT, localReference),
  );
  const parameterTypes = new Types(
    objectType("sample/Owner"),
    PrimitiveType.TYPE_INT,
  );
  const allocation = new ClassFileNewExpression(
    12,
    objectType("sample/Owner$1"),
    anonymousBody,
  );
  allocation.set("(LI)V", parameterTypes, parameters);

  const declarator = new LocalVariableDeclarator("captured0");
  const localDeclaration = new LocalVariableDeclarationStatement(
    PrimitiveType.TYPE_INT,
    declarator,
  );
  const declaration = method(
    body,
    owner,
    new Statements(new ExpressionStatement(allocation), localDeclaration),
  );
  const formalParameter = new FormalParameter(
    PrimitiveType.TYPE_INT,
    "captured0",
  );
  declaration.setFormalParameters(formalParameter);
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(declaration),
  );

  body.accept(new UpdateNewExpressionVisitor(new TypeMaker(loader)));

  assert.equal(allocation.getParameters(), parameters);
  assert.equal(allocation.getParameterTypes(), parameterTypes);
  assert.equal(parameters.size(), 0);
  assert.equal(parameterTypes.size(), 0);
  assert.equal(localVariable.getName(), "captured0");
  assert.equal(declarator.getName(), "x");
  assert.equal(localDeclaration.isFinal(), true);
  assert.equal(formalParameter.getName(), "x");
  assert.equal(formalParameter.isFinal(), true);
});

test("UpdateNewExpressionVisitor removes trailing synthetic nulls and suppresses repeat mutation", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const anonymousBody = new ClassFileBodyDeclaration(
    classFile("sample/Owner$1"),
    null,
    null,
    body,
  );
  const parameters = new Expressions(
    new IntegerConstantExpression(7, PrimitiveType.TYPE_INT, 1),
    new NullExpression(8, ObjectType.TYPE_OBJECT),
  );
  const parameterTypes = new Types(PrimitiveType.TYPE_INT, namelessType());
  const allocation = new ClassFileNewExpression(
    8,
    objectType("sample/Owner$1"),
    anonymousBody,
  );
  allocation.set("(ILX;)V", parameterTypes, parameters);
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));
  visitor.visitBodyDeclaration(body);

  visitor.visitNewExpression(allocation);
  visitor.visitNewExpression(allocation);

  assert.equal(parameters.size(), 1);
  assert.equal(parameterTypes.size(), 1);
  assert.equal(parameters.getFirst().getIntegerValue(), 1);
});

test("UpdateNewExpressionVisitor trims this-constructor outer and null parameters with Java's type-list asymmetry", () => {
  const owner = classFile("sample/Owner$Inner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  body.setOuterTypeFieldName("this$0");
  const parameters = new Expressions(
    new ThisExpression(1, objectType("sample/Owner")),
    new IntegerConstantExpression(2, PrimitiveType.TYPE_INT, 2),
    new NullExpression(3, ObjectType.TYPE_OBJECT),
  );
  const parameterTypes = new Types(
    objectType("sample/Owner"),
    PrimitiveType.TYPE_INT,
    namelessType(),
  );
  const invocation = new ClassFileConstructorInvocationExpression(
    3,
    objectType("sample/Owner$Inner"),
    "(Lsample/Owner;ILX;)V",
    parameterTypes,
    parameters,
  );
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));
  visitor.visitBodyDeclaration(body);

  visitor.visitConstructorInvocationExpression(invocation);

  assert.equal(invocation.getParameters(), parameters);
  assert.equal(invocation.getParameterTypes(), parameterTypes);
  assert.equal(parameters.size(), 1);
  assert.equal(parameters.getFirst().getIntegerValue(), 2);
  assert.equal(parameterTypes.size(), 2);
  assert.equal(parameterTypes.getFirst(), PrimitiveType.TYPE_INT);
  assert.equal(parameterTypes.getLast().getName(), null);
});

test("UpdateNewExpressionVisitor removes an assignable super outer parameter before the synthetic null", () => {
  const outerType = objectType("sample/Outer");
  class StubTypeMaker extends TypeMaker {
    public override makeTypeTypes(_internalTypeName: string): TypeTypes {
      const types = new TypeTypes();
      types.thisType = new InnerObjectType(
        "sample/Super$Inner",
        "sample.Super.Inner",
        "Inner",
        outerType,
      );
      return types;
    }

    public override isRawTypeAssignable(
      left: ObjectType,
      right: ObjectType,
    ): boolean {
      assert.equal(left, outerType);
      assert.equal(right, outerType);
      return true;
    }
  }

  const owner = classFile("sample/Outer$Inner", "sample/Super$Inner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  body.setOuterTypeFieldName("this$0");
  const parameters = new Expressions(
    new ThisExpression(1, outerType),
    new IntegerConstantExpression(2, PrimitiveType.TYPE_INT, 3),
    new NullExpression(3, ObjectType.TYPE_OBJECT),
  );
  const parameterTypes = new Types(
    outerType,
    PrimitiveType.TYPE_INT,
    namelessType(),
  );
  const invocation = new ClassFileSuperConstructorInvocationExpression(
    3,
    objectType("sample/Super$Inner"),
    "(Lsample/Outer;ILX;)V",
    parameterTypes,
    parameters,
  );
  const declaration = constructor(
    body,
    owner,
    new Statements(new ExpressionStatement(invocation)),
  );
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(declaration),
  );

  body.accept(new UpdateNewExpressionVisitor(new StubTypeMaker(loader)));

  assert.equal(parameters.size(), 1);
  assert.equal(parameters.getFirst().getIntegerValue(), 3);
  assert.equal(parameterTypes.size(), 2);
  assert.equal(parameterTypes.getFirst(), PrimitiveType.TYPE_INT);
  assert.equal(parameterTypes.getLast().getName(), null);
});

function localClass(
  outerBody: ClassFileBodyDeclaration,
  internalName: string,
  firstLineNumber: number,
): ClassFileClassDeclaration {
  const owner = classFile(internalName);
  const body = new ClassFileBodyDeclaration(owner, null, null, outerBody);
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(
      method(
        body,
        owner,
        new Statements(
          new ExpressionStatement(
            new IntegerConstantExpression(
              firstLineNumber,
              PrimitiveType.TYPE_INT,
              firstLineNumber,
            ),
          ),
        ),
        firstLineNumber,
      ),
    ),
  );
  return new ClassFileClassDeclaration(
    null,
    DeclarationFlag.SYNTHETIC,
    internalName,
    internalName.slice(internalName.lastIndexOf("$") + 1),
    null,
    ObjectType.TYPE_OBJECT,
    null,
    body,
  );
}

test("UpdateNewExpressionVisitor sorts and inserts local declarations by first line", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const later = localClass(body, "sample/Owner$2Later", 8);
  const earlier = localClass(body, "sample/Owner$1Earlier", 5);
  body.setInnerTypeDeclarations(
    new DefaultList<ClassFileTypeDeclaration | null>(later, earlier),
  );

  const firstAllocation = new ClassFileNewExpression(
    12,
    localObjectType("sample/Owner$2Later"),
  );
  const secondAllocation = new ClassFileNewExpression(
    13,
    localObjectType("sample/Owner$1Earlier"),
  );
  const statements = new Statements(
    new ExpressionStatement(
      new IntegerConstantExpression(2, PrimitiveType.TYPE_INT, 0),
    ),
    new ExpressionStatement(firstAllocation),
    new ExpressionStatement(secondAllocation),
  );
  const declaration = method(body, owner, statements);
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(declaration),
  );

  body.accept(new UpdateNewExpressionVisitor(new TypeMaker(loader)));

  assert.equal(body.getInnerTypeDeclarations()!.size(), 0);
  assert.equal(later.getFlags() & DeclarationFlag.SYNTHETIC, 0);
  assert.equal(earlier.getFlags() & DeclarationFlag.SYNTHETIC, 0);
  assert.equal(statements.size(), 5);
  assert.equal(
    (statements.get(1) as TypeDeclarationStatement).getTypeDeclaration(),
    earlier,
  );
  assert.equal(
    (statements.get(2) as TypeDeclarationStatement).getTypeDeclaration(),
    later,
  );
  assert.equal(statements.get(3).getExpression(), firstAllocation);
  assert.equal(statements.get(4).getExpression(), secondAllocation);
});

test("UpdateNewExpressionVisitor inserts unknown-line local classes immediately before their allocation", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const local = localClass(body, "sample/Owner$1Local", 5);
  body.setInnerTypeDeclarations(
    new DefaultList<ClassFileTypeDeclaration | null>(local),
  );
  const allocation = new ClassFileNewExpression(
    0,
    localObjectType("sample/Owner$1Local"),
  );
  const statements = new Statements(new ExpressionStatement(allocation));
  const declaration = method(body, owner, statements);
  body.setMethodDeclarations(
    new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(declaration),
  );

  body.accept(new UpdateNewExpressionVisitor(new TypeMaker(loader)));

  assert.equal(statements.size(), 2);
  assert.equal(
    (statements.getFirst() as TypeDeclarationStatement).getTypeDeclaration(),
    local,
  );
  assert.equal(statements.getLast().getExpression(), allocation);
});

test("UpdateNewExpressionVisitor preserves source cast and range failure timing", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));
  visitor.visitBodyDeclaration(body);
  const plain = new NewExpression(1, objectType("sample/Plain"), "()V");

  assert.equal(
    errorName(() => visitor.visitNewExpression(plain)),
    "ClassCastException",
  );
  assert.equal(errorName(() => visitor.visitNewExpression(plain)), "none");

  const anonymousBody = new ClassFileBodyDeclaration(
    classFile("sample/Owner$1"),
    null,
    null,
    body,
  );
  anonymousBody.setSyntheticInnerFieldNames(
    new DefaultList("val$a", "val$b"),
  );
  const parameters = new Expressions(
    new IntegerConstantExpression(2, PrimitiveType.TYPE_INT, 1),
  );
  const parameterTypes = new Types(PrimitiveType.TYPE_INT);
  const allocation = new ClassFileNewExpression(
    2,
    objectType("sample/Owner$1"),
    anonymousBody,
  );
  allocation.set("(I)V", parameterTypes, parameters);

  assert.equal(
    errorName(() => visitor.visitNewExpression(allocation)),
    "IndexOutOfBoundsException",
  );
  assert.equal(parameters.size(), 1);
  assert.equal(parameterTypes.size(), 1);
});
