import assert from "node:assert/strict";
import test from "node:test";

import { AssertStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/AssertStatement.ts";
import { DoWhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/DoWhileStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { ForEachStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForEachStatement.ts";
import { IfElseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfElseStatement.ts";
import { IfStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfStatement.ts";
import { LambdaExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LambdaExpressionStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { SwitchStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import { SynchronizedStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/SynchronizedStatement.ts";
import { ThrowStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ThrowStatement.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ExposedStatementVisitor } from "../support/fragmenterStatementVisitorObservations.ts";

test("reports Java NullPointerException names for required statement collaborators", () => {
  const condition = new LocalVariableReferenceExpression(
    50,
    PrimitiveType.TYPE_BOOLEAN,
    "condition",
  );
  const statements = [
    new AssertStatement(null, null),
    new DoWhileStatement(null, null),
    new ExpressionStatement(null),
    new ForEachStatement(PrimitiveType.TYPE_INT, "item", null, null),
    new LambdaExpressionStatement(null),
    new ReturnExpressionStatement(15, null),
    new ThrowStatement(null),
    new WhileStatement(null, null),
    new IfStatement(null, null),
    new IfElseStatement(condition, null, new ReturnExpressionStatement(51, condition)),
    new IfElseStatement(condition, new ReturnExpressionStatement(51, condition), null),
    new SwitchStatement(condition, null),
    new SynchronizedStatement(null, null),
  ];

  for (const statement of statements) {
    assert.match(
      new ExposedStatementVisitor().failureRecord(statement),
      /^NullPointerException\|/,
    );
  }
});
