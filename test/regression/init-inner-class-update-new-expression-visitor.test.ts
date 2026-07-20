import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { StaticInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import {
  InnerObjectType,
  ObjectType,
} from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { ClassFileConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileNewExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import {
  TypeMaker,
  TypeTypes,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { UpdateNewExpressionVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInnerClassVisitor.ts";

const loader: Loader = {
  canLoad: () => false,
  load: () => null,
};

function classFile(name: string): ClassFile {
  return new ClassFile(52, 0, 0, name, "java/lang/Object", null, null, null, null);
}

function objectType(name: string): ObjectType {
  return new ObjectType(
    name,
    name.replaceAll("/", "."),
    name.slice(name.lastIndexOf("/") + 1),
  );
}

function localObjectType(name: string): ObjectType {
  return new ObjectType(name, null, name.slice(name.lastIndexOf("$") + 1));
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

function constructor(
  body: ClassFileBodyDeclaration,
  owner: ClassFile | null,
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

class ExposedUpdateNewExpressionVisitor extends UpdateNewExpressionVisitor {
  public getCurrentBodyDeclaration(): ClassFileBodyDeclaration | null {
    return this.bodyDeclaration;
  }

  public hasVisitedNullNewExpression(): boolean {
    return (this.newExpressions as Set<NewExpression | null>).has(null);
  }

  public removeNullFirstExpression(): unknown {
    return this.removeFirstExpression(null as never);
  }

  public removeNullFirstType(): unknown {
    return this.removeFirstType(null as never);
  }
}

test("UpdateNewExpressionVisitor defers converter declaration casts until local insertion", () => {
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));
  const method = new MethodDeclaration(
    0,
    "run",
    PrimitiveType.TYPE_VOID,
    "()V",
    new Statements(),
  );
  const initializer = new StaticInitializerDeclaration(
    "()V",
    new Statements(),
  );

  assert.doesNotThrow(() => visitor.visitMethodDeclaration(method));
  assert.doesNotThrow(() =>
    visitor.visitStaticInitializerDeclaration(initializer),
  );
});

test("UpdateNewExpressionVisitor preserves direct-null visitor dispatch and state timing", () => {
  const visitor = new ExposedUpdateNewExpressionVisitor(new TypeMaker(loader));
  const body = new ClassFileBodyDeclaration(
    classFile("sample/Owner"),
    null,
    null,
    null,
  );
  visitor.visitBodyDeclaration(body);

  assert.equal(
    errorName(() => visitor.visitBodyDeclaration(null as never)),
    "NullPointerException",
  );
  assert.equal(visitor.getCurrentBodyDeclaration(), null);
  assert.equal(
    errorName(() => visitor.visitMethodDeclaration(null as never)),
    "NullPointerException",
  );
  assert.equal(
    errorName(() => visitor.visitStaticInitializerDeclaration(null as never)),
    "NullPointerException",
  );
  assert.equal(
    errorName(() => visitor.visitStatements(null as never)),
    "NullPointerException",
  );
  assert.equal(
    errorName(() => visitor.visitNewExpression(null as never)),
    "NullPointerException",
  );
  assert.equal(visitor.hasVisitedNullNewExpression(), true);
  assert.equal(
    errorName(() => visitor.visitNewExpression(null as never)),
    "NullPointerException",
  );
  assert.equal(
    errorName(() =>
      visitor.visitSuperConstructorInvocationExpression(null as never),
    ),
    "NullPointerException",
  );
  assert.equal(
    errorName(() => visitor.visitConstructorInvocationExpression(null as never)),
    "NullPointerException",
  );
  assert.equal(
    errorName(() => visitor.removeNullFirstExpression()),
    "NullPointerException",
  );
  assert.equal(
    errorName(() => visitor.removeNullFirstType()),
    "NullPointerException",
  );
});

test("UpdateNewExpressionVisitor preserves nullable local bodies and lazy invocation type dereference", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const local = new ClassFileClassDeclaration(
    null,
    DeclarationFlag.SYNTHETIC,
    "sample/Owner$1Local",
    "1Local",
    null,
    ObjectType.TYPE_OBJECT,
    null,
    null,
  );
  body.setInnerTypeDeclarations(
    new DefaultList<ClassFileTypeDeclaration | null>(local),
  );
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));
  visitor.visitBodyDeclaration(body);
  const allocation = new ClassFileNewExpression(
    4,
    localObjectType("sample/Owner$1Local"),
  );

  assert.doesNotThrow(() => visitor.visitNewExpression(allocation));
  assert.equal(body.getInnerTypeDeclarations()!.size(), 0);
  assert.equal(local.getFlags() & DeclarationFlag.SYNTHETIC, 0);

  const invocation = new ClassFileConstructorInvocationExpression(
    5,
    objectType("sample/Owner"),
    "(I)V",
    null,
    new IntegerConstantExpression(5, PrimitiveType.TYPE_INT, 1),
  );
  assert.doesNotThrow(() =>
    visitor.visitConstructorInvocationExpression(invocation),
  );
});

test("UpdateNewExpressionVisitor preserves Java substring failure for short synthetic names", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const anonymousBody = new ClassFileBodyDeclaration(
    classFile("sample/Owner$1"),
    null,
    null,
    body,
  );
  anonymousBody.setSyntheticInnerFieldNames(new DefaultList("x"));
  const localVariable = new PrimitiveLocalVariable(
    1,
    0,
    PrimitiveType.TYPE_INT,
    "captured0",
  );
  const allocation = new ClassFileNewExpression(
    6,
    objectType("sample/Owner$1"),
    anonymousBody,
  );
  allocation.set(
    "(I)V",
    PrimitiveType.TYPE_INT,
    new ClassFileLocalVariableReferenceExpression(6, 0, localVariable),
  );
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));
  visitor.visitBodyDeclaration(body);

  assert.equal(
    errorName(() => visitor.visitNewExpression(allocation)),
    "StringIndexOutOfBoundsException",
  );
});

test("UpdateNewExpressionVisitor preserves null owner-name dereference while searching outer bodies", () => {
  const owner = new ClassFile(
    52,
    0,
    0,
    null,
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));
  visitor.visitBodyDeclaration(body);
  const allocation = new ClassFileNewExpression(
    7,
    objectType("sample/Missing"),
  );

  assert.equal(
    errorName(() => visitor.visitNewExpression(allocation)),
    "NullPointerException",
  );
});

test("UpdateNewExpressionVisitor defers nullable constructor and super state dereferences", () => {
  const body = new ClassFileBodyDeclaration(
    classFile("sample/Owner"),
    null,
    null,
    null,
  );
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));

  assert.doesNotThrow(() =>
    visitor.visitConstructorDeclaration(constructor(body, null, new Statements())),
  );

  const primitiveSuper = new ClassFileSuperConstructorInvocationExpression(
    8,
    objectType("sample/Super"),
    "(I)V",
    null,
    new IntegerConstantExpression(8, PrimitiveType.TYPE_INT, 1),
  );
  assert.doesNotThrow(() =>
    new UpdateNewExpressionVisitor(
      new TypeMaker(loader),
    ).visitSuperConstructorInvocationExpression(primitiveSuper),
  );
});

test("UpdateNewExpressionVisitor passes nullable super metadata through Java call boundaries", () => {
  let observedSuperName: string | null | undefined;
  let observedOuterType: ObjectType | null | undefined;

  class StubTypeMaker extends TypeMaker {
    public override makeTypeTypes(internalTypeName: string): TypeTypes {
      observedSuperName = internalTypeName;
      const types = new TypeTypes();
      types.thisType = new InnerObjectType(
        "sample/Super$Inner",
        "sample.Super.Inner",
        "Inner",
        null as unknown as ObjectType,
      );
      return types;
    }

    public override isRawTypeAssignable(
      left: ObjectType,
      _right: ObjectType,
    ): boolean {
      observedOuterType = left;
      return false;
    }
  }

  const owner = new ClassFile(
    52,
    0,
    0,
    "sample/Inner",
    null,
    null,
    null,
    null,
    null,
  );
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  body.setOuterTypeFieldName("this$0");
  const outerType = objectType("sample/Outer");
  const superInvocation = new ClassFileSuperConstructorInvocationExpression(
    9,
    objectType("sample/Super"),
    "(Lsample/Outer;)V",
    outerType,
    new ThisExpression(9, outerType),
  );
  const visitor = new UpdateNewExpressionVisitor(new StubTypeMaker(loader));
  visitor.visitBodyDeclaration(body);

  assert.doesNotThrow(() =>
    visitor.visitConstructorDeclaration(
      constructor(body, owner, new Statements(new ExpressionStatement(superInvocation))),
    ),
  );
  assert.equal(observedSuperName, null);
  assert.equal(observedOuterType, null);
});

test("UpdateNewExpressionVisitor preserves Java null TypeMaker failure timing", () => {
  const owner = classFile("sample/Inner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  body.setOuterTypeFieldName("this$0");
  const outerType = objectType("sample/Outer");
  const superInvocation = new ClassFileSuperConstructorInvocationExpression(
    10,
    objectType("sample/Super"),
    "(Lsample/Outer;)V",
    outerType,
    new ThisExpression(10, outerType),
  );
  const visitor = new UpdateNewExpressionVisitor(
    null as unknown as TypeMaker,
  );
  visitor.visitBodyDeclaration(body);

  assert.equal(
    errorName(() =>
      visitor.visitConstructorDeclaration(
        constructor(
          body,
          owner,
          new Statements(new ExpressionStatement(superInvocation)),
        ),
      ),
    ),
    "NullPointerException",
  );
});

test("UpdateNewExpressionVisitor reports Java null failures for malformed captured locals", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const anonymousBody = new ClassFileBodyDeclaration(
    classFile("sample/Owner$1"),
    null,
    null,
    body,
  );
  anonymousBody.setSyntheticInnerFieldNames(new DefaultList("val$x"));
  const localVariable = new PrimitiveLocalVariable(
    1,
    0,
    PrimitiveType.TYPE_INT,
    "captured0",
  );
  const reference = new ClassFileLocalVariableReferenceExpression(
    10,
    0,
    localVariable,
  );
  reference.setLocalVariable(null as never);
  const nullLocalAllocation = new ClassFileNewExpression(
    10,
    objectType("sample/Owner$1"),
    anonymousBody,
  );
  nullLocalAllocation.set("(I)V", PrimitiveType.TYPE_INT, reference);
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));
  visitor.visitBodyDeclaration(body);

  assert.equal(
    errorName(() => visitor.visitNewExpression(nullLocalAllocation)),
    "NullPointerException",
  );

  const nullParameterBody = new ClassFileBodyDeclaration(
    classFile("sample/Owner$2"),
    null,
    null,
    body,
  );
  nullParameterBody.setSyntheticInnerFieldNames(new DefaultList("val$y"));
  const nullParameterAllocation = new ClassFileNewExpression(
    11,
    objectType("sample/Owner$2"),
    nullParameterBody,
  );
  const nullParameters = new Expressions(
    new IntegerConstantExpression(11, PrimitiveType.TYPE_INT, 1),
  );
  nullParameters.set(0, null as unknown as Expression);
  nullParameterAllocation.set(
    "(I)V",
    new Types(PrimitiveType.TYPE_INT),
    nullParameters,
  );

  assert.equal(
    errorName(() => visitor.visitNewExpression(nullParameterAllocation)),
    "NullPointerException",
  );
});

test("UpdateNewExpressionVisitor dereferences nullable synthetic names only for captured locals", () => {
  const owner = classFile("sample/Owner");
  const body = new ClassFileBodyDeclaration(owner, null, null, null);
  const anonymousBody = new ClassFileBodyDeclaration(
    classFile("sample/Owner$3"),
    null,
    null,
    body,
  );
  const syntheticNames = new DefaultList<string | null>();
  syntheticNames.add(null);
  anonymousBody.setSyntheticInnerFieldNames(syntheticNames);
  const parameters = new Expressions(
    new IntegerConstantExpression(12, PrimitiveType.TYPE_INT, 1),
  );
  const parameterTypes = new Types(PrimitiveType.TYPE_INT);
  const allocation = new ClassFileNewExpression(
    12,
    objectType("sample/Owner$3"),
    anonymousBody,
  );
  allocation.set("(I)V", parameterTypes, parameters);
  const visitor = new UpdateNewExpressionVisitor(new TypeMaker(loader));
  visitor.visitBodyDeclaration(body);

  assert.doesNotThrow(() => visitor.visitNewExpression(allocation));
  assert.equal(parameters.size(), 0);
  assert.equal(parameterTypes.size(), 0);
});
