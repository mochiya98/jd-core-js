import assert from "node:assert/strict";
import test from "node:test";

import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { AbstractLambdaExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLambdaExpression.ts";
import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { LambdaFormalParametersExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LambdaFormalParametersExpression.ts";
import { LambdaIdentifiersExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LambdaIdentifiersExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

class TestLambdaExpression extends AbstractLambdaExpression {
  public constructor(type: Type, statements: NoStatement);
  public constructor(lineNumber: number, type: Type, statements: NoStatement);
  public constructor(
    lineNumberOrType: number | Type,
    typeOrStatements: Type | NoStatement,
    statements?: NoStatement,
  ) {
    if (typeof lineNumberOrType === "number") {
      super(lineNumberOrType, typeOrStatements as Type, statements!);
    } else {
      super(lineNumberOrType, typeOrStatements as NoStatement);
    }
  }

  public override accept(_visitor: ExpressionVisitor): void {}
}

class RecordingVisitor extends AbstractNopExpressionVisitor {
  public readonly calls: string[] = [];

  public override visitLambdaFormalParametersExpression(
    _expression: LambdaFormalParametersExpression,
  ): void {
    this.calls.push("formal");
  }

  public override visitLambdaIdentifiersExpression(
    _expression: LambdaIdentifiersExpression,
  ): void {
    this.calls.push("identifiers");
  }
}

test("lambda expressions preserve constructor state, identity, mutation asymmetry, priority, and exact text", () => {
  const statements = NoStatement.NO_STATEMENT;
  const initialType = PrimitiveType.TYPE_INT;
  const replacementType = PrimitiveType.TYPE_LONG;
  const base = new TestLambdaExpression(initialType, statements);
  assert.equal(base.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(base.getType(), initialType);
  assert.equal(base.getStatements(), statements);
  assert.equal(base.getPriority(), 17);
  base.setType(replacementType);
  assert.equal(base.getType(), replacementType);

  const explicitBase = new TestLambdaExpression(
    0x1_0000_0001,
    initialType,
    statements,
  );
  assert.equal(explicitBase.getLineNumber(), 1);

  const firstParameter = new FormalParameter(PrimitiveType.TYPE_INT, "first");
  const replacementParameter = new FormalParameter(
    PrimitiveType.TYPE_LONG,
    "replacement",
  );
  const implicitFormal = new LambdaFormalParametersExpression(
    initialType,
    firstParameter,
    statements,
  );
  assert.equal(implicitFormal.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(implicitFormal.getFormalParameters(), firstParameter);

  const formal = new LambdaFormalParametersExpression(
    0xffff_ffff,
    initialType,
    firstParameter,
    statements,
  );
  assert.equal(formal.getLineNumber(), -1);
  assert.equal(formal.getFormalParameters(), firstParameter);
  assert.equal(formal.getStatements(), statements);
  assert.equal(formal.getPriority(), 17);
  assert.equal(
    formal.toString(),
    "LambdaFormalParametersExpression{FormalParameter{PrimitiveType{primitive=int} first} -> NoStatement}",
  );
  formal.setParameters(replacementParameter);
  assert.equal(formal.getFormalParameters(), replacementParameter);

  const parameterNames: (string | null)[] = ["left", null, "right"];
  const explicitIdentifiers = new LambdaIdentifiersExpression(
    0x1_0000_0001,
    initialType,
    replacementType,
    parameterNames,
    statements,
  );
  assert.equal(explicitIdentifiers.getLineNumber(), 1);
  assert.equal(explicitIdentifiers.getParameterNames(), parameterNames);

  const identifiers = new LambdaIdentifiersExpression(
    initialType,
    replacementType,
    parameterNames,
    statements,
  );
  assert.equal(identifiers.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(identifiers.getReturnedType(), replacementType);
  assert.equal(identifiers.getParameterNames(), parameterNames);
  assert.equal(identifiers.getStatements(), statements);
  assert.equal(identifiers.getPriority(), 17);
  assert.equal(
    identifiers.toString(),
    "LambdaIdentifiersExpression{[left, null, right] -> NoStatement}",
  );
  parameterNames[0] = "changed";
  parameterNames.push("tail");
  assert.equal(
    identifiers.toString(),
    "LambdaIdentifiersExpression{[changed, null, right, tail] -> NoStatement}",
  );
  assert.equal(
    typeof (identifiers as unknown as { setParameters?: unknown }).setParameters,
    "undefined",
  );
});

test("lambda expressions preserve Java null text and exact named visitor dispatch", () => {
  const formal = new LambdaFormalParametersExpression(
    null as unknown as Type,
    null,
    null,
  );
  const identifiers = new LambdaIdentifiersExpression(
    null as unknown as Type,
    null,
    null,
    null,
  );
  assert.equal(
    formal.toString(),
    "LambdaFormalParametersExpression{null -> null}",
  );
  assert.equal(
    identifiers.toString(),
    "LambdaIdentifiersExpression{null -> null}",
  );

  const visitor = new RecordingVisitor();
  formal.accept(visitor);
  identifiers.accept(visitor);
  assert.deepEqual(visitor.calls, ["formal", "identifiers"]);
});
