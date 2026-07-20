import assert from "node:assert/strict";
import test from "node:test";

import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileForStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileForStatement.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import type { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

function assignment(
  variable: PrimitiveLocalVariable,
  offset: number,
): {
  readonly expression: BinaryOperatorExpression;
  readonly reference: ClassFileLocalVariableReferenceExpression;
} {
  const reference = new ClassFileLocalVariableReferenceExpression(
    offset,
    offset,
    variable,
  );

  return {
    expression: new BinaryOperatorExpression(
      offset,
      PrimitiveType.TYPE_INT,
      reference,
      "=",
      new IntegerConstantExpression(offset, PrimitiveType.TYPE_INT, 0),
      16,
    ),
    reference,
  };
}

test("splits one local-variable identity across repeated for-init ranges", () => {
  const statements = new Statements();
  const frame = new Frame(null, statements);
  const variable = new PrimitiveLocalVariable(
    1,
    0,
    PrimitiveType.TYPE_INT,
    "index",
  );
  variable.setDeclared(false);
  variable.setToOffset(100, true);
  frame.addLocalVariable(variable);

  const first = assignment(variable, 10);
  const second = assignment(variable, 30);
  statements.add(
    new ClassFileForStatement(10, 19, first.expression, null, null, null),
  );
  statements.add(
    new ClassFileForStatement(30, 39, second.expression, null, null, null),
  );

  frame.updateLocalVariableInForStatements(null as unknown as TypeMaker);

  const secondRange = frame.getLocalVariable(1);
  assert.notEqual(secondRange, null);
  assert.notEqual(secondRange, variable);
  assert.equal(secondRange?.getNext(), variable);
  assert.equal(variable.getFromOffset(), 10);
  assert.equal(variable.getToOffset(), 19);
  assert.equal(secondRange?.getFromOffset(), 30);
  assert.equal(secondRange?.getToOffset(), 39);
  assert.equal(first.reference.getLocalVariable(), variable);
  assert.equal(second.reference.getLocalVariable(), secondRange);
  assert.deepEqual([...variable.getReferences()], [first.reference]);
  assert.deepEqual([...secondRange?.getReferences() ?? []], [second.reference]);
});
