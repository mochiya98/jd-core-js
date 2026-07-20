import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { AddCastExpressionVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AddCastExpressionVisitor.ts";

const emptyLoader: Loader = {
  canLoad: () => false,
  load: () => null,
};

class NonAssignableTypeMaker extends TypeMaker {
  public constructor() {
    super(emptyLoader);
  }

  public override isAssignable(): boolean {
    return false;
  }
}

class ExposedVisitor extends AddCastExpressionVisitor {
  public setReturnedType(type: Type | null): void {
    this.returnedType = type;
  }

  public rewrite(
    type: BaseType,
    expression: BaseExpression,
    forceCast: boolean,
    unique: boolean,
  ): BaseExpression {
    return this.updateParameters(type, expression, forceCast, unique)!;
  }
}

function objectType(name: string): ObjectType {
  return new ObjectType(`sample/${name}`, `sample.${name}`, name);
}

function errorName(action: () => void): string {
  try {
    action();
    return "none";
  } catch (error) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("AddCastExpressionVisitor preserves Java null-return timing", () => {
  const visitor = new ExposedVisitor(new NonAssignableTypeMaker());
  visitor.setReturnedType(null);

  const nullExpression = new NullExpression(1, ObjectType.TYPE_OBJECT);
  const nullReturn = new ReturnExpressionStatement(nullExpression);
  assert.equal(errorName(() => nullReturn.accept(visitor)), "none");
  assert.equal(nullReturn.getExpression(), nullExpression);

  const valueReturn = new ReturnExpressionStatement(
    new LocalVariableReferenceExpression(2, objectType("Source"), "value"),
  );
  assert.equal(errorName(() => valueReturn.accept(visitor)), "NullPointerException");
});

test("AddCastExpressionVisitor reports Java-named null failures at dereference sites", () => {
  const visitor = new ExposedVisitor(new NonAssignableTypeMaker());

  const nullReceiver = new MethodInvocationExpression(
    PrimitiveType.TYPE_VOID,
    null as unknown as Expression,
    "sample/Owner",
    "m",
    "()V",
  );
  assert.equal(errorName(() => nullReceiver.accept(visitor)), "NullPointerException");

  const malformedCast = new CastExpression(
    3,
    objectType("Other"),
    null as unknown as Expression,
  );
  assert.equal(
    errorName(() => {
      visitor.rewrite(objectType("Target"), malformedCast, false, false);
    }),
    "NullPointerException",
  );
});
