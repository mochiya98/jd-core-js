import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileMethodInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { MethodTypes, TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { UpdateBridgeMethodVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateBridgeMethodVisitor.ts";

const emptyLoader: Loader = {
  canLoad: () => false,
  load: () => null,
};

class NullReturnedTypeMaker extends TypeMaker {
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

    const result = new MethodTypes();
    result.returnedType = null;
    result.parameterTypes = null;
    return result;
  }
}

class ExposedVisitor extends UpdateBridgeMethodVisitor {
  public rewrite(expression: Expression): Expression {
    return this.updateExpression(expression);
  }
}

function body(internalName: string): ClassFileBodyDeclaration {
  const classFile = new ClassFile(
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
  return new ClassFileBodyDeclaration(classFile, null, null, null);
}

function bridgeMethod(
  owner: ClassFileBodyDeclaration,
  expression: Expression,
): ClassFileMethodDeclaration {
  const declaration = new ClassFileMethodDeclaration(
    owner,
    owner.getClassFile(),
    new Method(Constants.ACC_STATIC, "access$000", "()I", null, null),
    "access$000",
    PrimitiveType.TYPE_INT,
    null,
    new Map(),
    new Map(),
  );
  declaration.setStatements(new ReturnExpressionStatement(expression));
  owner.setMethodDeclarations(
    new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(declaration),
  );
  return declaration;
}

function bridgeCall(ownerType: ObjectType): ClassFileMethodInvocationExpression {
  return new ClassFileMethodInvocationExpression(
    10,
    null,
    PrimitiveType.TYPE_INT,
    new ObjectTypeReferenceExpression(ownerType),
    ownerType.getInternalName()!,
    "access$000",
    "()I",
    null,
    null,
  );
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("UpdateBridgeMethodVisitor preserves source-review null timing", () => {
  const typeMaker = new NullReturnedTypeMaker();
  const visitor = new ExposedVisitor(typeMaker);
  const owner = body("sample/Owner");
  const ownerType = new ObjectType("sample/Owner", "sample.Owner", "Owner");
  const targetType = new ObjectType("sample/Target", "sample.Target", "Target");
  const target = new MethodInvocationExpression(
    PrimitiveType.TYPE_INT,
    new ObjectTypeReferenceExpression(targetType),
    "sample/Target",
    "read",
    "()I",
    null,
  );
  bridgeMethod(owner, target);

  assert.equal(visitor.init(owner), true);
  const replacement = visitor.rewrite(bridgeCall(ownerType));
  assert.ok(replacement instanceof ClassFileMethodInvocationExpression);
  assert.equal(replacement.getType(), null);

  target.setExpression(null as unknown as Expression);
  assert.equal(errorName(() => visitor.rewrite(bridgeCall(ownerType))), "NullPointerException");

  const nullTargetOwner = body("sample/NullTarget");
  bridgeMethod(
    nullTargetOwner,
    new MethodInvocationExpression(
      PrimitiveType.TYPE_INT,
      null as unknown as Expression,
      "sample/Target",
      "read",
      "()I",
      null,
    ),
  );
  assert.equal(errorName(() => visitor.init(nullTargetOwner)), "NullPointerException");

  const nullPostOwner = body("sample/NullPost");
  bridgeMethod(
    nullPostOwner,
    new PostOperatorExpression(null as unknown as Expression, "++"),
  );
  assert.equal(errorName(() => visitor.init(nullPostOwner)), "NullPointerException");
});
