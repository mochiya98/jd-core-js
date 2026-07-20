import assert from "node:assert/strict";
import test from "node:test";

import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { AutoboxingVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AutoboxingVisitor.ts";

class ExposedVisitor extends AutoboxingVisitor {
  public rewrite(expression: Expression): Expression {
    return this.updateExpression(expression);
  }
}

class RecordingInvocation extends MethodInvocationExpression {
  public readonly events: string[] = [];

  public override getInternalTypeName(): string {
    this.events.push("internal");
    return super.getInternalTypeName();
  }

  public override getParameters(): BaseExpression {
    this.events.push("parameters");
    return super.getParameters();
  }

  public override getExpression(): Expression {
    this.events.push("expression");
    return super.getExpression();
  }

  public override getName(): string {
    this.events.push("name");
    return super.getName();
  }

  public override getDescriptor(): string {
    this.events.push("descriptor");
    return super.getDescriptor();
  }
}

test("AutoboxingVisitor preserves Java repeated getter evaluation order", () => {
  const visitor = new ExposedVisitor();
  const parameter = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1);
  const staticCall = new RecordingInvocation(
    ObjectType.TYPE_INTEGER,
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
    "java/lang/Integer",
    "valueOf",
    "(I)Ljava/lang/Integer;",
    parameter,
  );

  assert.strictEqual(visitor.rewrite(staticCall), parameter);
  assert.deepEqual(staticCall.events, [
    "internal",
    "parameters",
    "parameters",
    "expression",
    "name",
    "descriptor",
    "internal",
    "parameters",
  ]);

  const receiver = new LocalVariableReferenceExpression(
    ObjectType.TYPE_INTEGER,
    "value",
  );
  const instanceCall = new RecordingInvocation(
    PrimitiveType.TYPE_INT,
    receiver,
    "java/lang/Integer",
    "intValue",
    "()I",
    null,
  );

  assert.strictEqual(visitor.rewrite(instanceCall), receiver);
  assert.deepEqual(instanceCall.events, [
    "internal",
    "parameters",
    "expression",
    "name",
    "internal",
    "descriptor",
    "internal",
    "expression",
  ]);
});
