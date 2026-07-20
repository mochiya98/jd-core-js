import assert from "node:assert/strict";
import test from "node:test";

import type { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import { DeclaredSyntheticLocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/DeclaredSyntheticLocalVariableVisitor.ts";

class InspectableVisitor extends DeclaredSyntheticLocalVariableVisitor {
  public references(): readonly LocalVariableReferenceExpression[] {
    return [...this.localVariableReferenceExpressions];
  }
}

test("records a null-backed reference before the Java null dereference", () => {
  const localVariable = new GenericLocalVariable(
    1,
    1,
    new GenericType("T"),
    "value",
  );
  const reference = new ClassFileLocalVariableReferenceExpression(
    1,
    1,
    localVariable,
  );
  reference.setLocalVariable(null as unknown as GenericLocalVariable);
  const visitor = new InspectableVisitor();

  assert.throws(
    () => reference.accept(visitor),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.deepEqual(visitor.references(), [reference]);
});
