import assert from "node:assert/strict";
import test from "node:test";

import { ArrayVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { NewInitializedArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewInitializedArray.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

class RecordingVisitor extends AbstractNopExpressionVisitor {
  public readonly calls: NewInitializedArray[] = [];

  public override visitNewInitializedArray(
    expression: NewInitializedArray,
  ): void {
    this.calls.push(expression);
  }
}

test("NewInitializedArray preserves both constructor forms, identity, text, and dispatch", () => {
  const type = new ObjectType("pkg/Owner", "pkg.Owner", "Owner", 1);
  const initializer = new ArrayVariableInitializer(PrimitiveType.TYPE_INT);
  const implicitLine = new NewInitializedArray(type, initializer);
  const explicitLine = new NewInitializedArray(
    0x1_0000_0001,
    type,
    initializer,
  );

  assert.equal(implicitLine.getLineNumber(), 0);
  assert.equal(explicitLine.getLineNumber(), 1);
  assert.equal(implicitLine.getType(), type);
  assert.equal(implicitLine.getArrayInitializer(), initializer);
  assert.equal(implicitLine.getPriority(), 0);
  assert.equal(implicitLine.isNewInitializedArray(), true);
  assert.equal(
    implicitLine.toString(),
    "NewInitializedArray{new ObjectType{pkg/Owner, dimension=1} [[]]}",
  );

  implicitLine.setType(PrimitiveType.TYPE_INT);
  assert.equal(implicitLine.getType(), PrimitiveType.TYPE_INT);
  assert.equal(implicitLine.getArrayInitializer(), initializer);

  const visitor = new RecordingVisitor();
  implicitLine.accept(visitor);
  assert.deepEqual(visitor.calls, [implicitLine]);

  const nulls = new NewInitializedArray(
    null as unknown as Type,
    null as unknown as ArrayVariableInitializer,
  );
  assert.equal(nulls.getType(), null);
  assert.equal(nulls.getArrayInitializer(), null);
  assert.equal(nulls.toString(), "NewInitializedArray{new null [null]}");
});
