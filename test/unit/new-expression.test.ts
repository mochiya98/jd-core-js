import assert from "node:assert/strict";
import test from "node:test";

import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { AbstractLineNumberTypeExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberTypeExpression.ts";
import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

class ParameterExpression extends AbstractLineNumberTypeExpression {
  public constructor(lineNumber: number, type: Type) {
    super(lineNumber, type);
  }

  public override accept(_visitor: ExpressionVisitor): void {}
}

class RecordingVisitor extends AbstractNopExpressionVisitor {
  public readonly calls: NewExpression[] = [];

  public override visitNewExpression(expression: NewExpression): void {
    this.calls.push(expression);
  }
}

test("NewExpression preserves both constructor forms, aliasing, mutation, nulls, and exact text", () => {
  const type = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const replacementType = new ObjectType(
    "pkg/Replacement",
    "pkg.Replacement",
    "Replacement",
  );
  const parameters = new ParameterExpression(7, PrimitiveType.TYPE_INT);
  const body = new BodyDeclaration("pkg/Owner$1", null as never);

  const expression = new NewExpression(0x1_0000_0001, type, "(I)V");
  assert.equal(expression.getLineNumber(), 1);
  assert.equal(expression.getObjectType(), type);
  assert.equal(expression.getType(), type);
  assert.equal(expression.getDescriptor(), "(I)V");
  assert.equal(expression.getParameters(), null);
  assert.equal(expression.getBodyDeclaration(), null);
  assert.equal(expression.getPriority(), 0);
  assert.equal(expression.isNewExpression(), true);
  assert.equal(expression.toString(), "NewExpression{new ObjectType{pkg/Owner}}");

  expression.setObjectType(replacementType);
  assert.equal(expression.getObjectType(), replacementType);
  assert.equal(expression.getType(), replacementType);
  expression.setType(type);
  assert.equal(expression.getObjectType(), type);
  assert.equal(expression.getType(), type);
  expression.setParameters(parameters);
  assert.equal(expression.getParameters(), parameters);
  expression.setParameters(null);
  assert.equal(expression.getParameters(), null);

  const anonymous = new NewExpression(0xffff_ffff, type, "()V", body);
  assert.equal(anonymous.getLineNumber(), -1);
  assert.equal(anonymous.getBodyDeclaration(), body);
  assert.equal(anonymous.getParameters(), null);

  const nulls = new NewExpression(
    3,
    null as unknown as ObjectType,
    null as unknown as string,
    null,
  );
  assert.equal(nulls.getObjectType(), null);
  assert.equal(nulls.getType(), null);
  assert.equal(nulls.getDescriptor(), null);
  assert.equal(nulls.getParameters(), null);
  assert.equal(nulls.getBodyDeclaration(), null);
  assert.equal(nulls.toString(), "NewExpression{new null}");
});

test("NewExpression dispatches to the exact named visitor method", () => {
  const expression = new NewExpression(5, ObjectType.TYPE_STRING, "()V");
  const visitor = new RecordingVisitor();

  expression.accept(visitor);

  assert.deepEqual(visitor.calls, [expression]);
});
