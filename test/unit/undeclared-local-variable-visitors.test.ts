import assert from "node:assert/strict";
import test from "node:test";

import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { LocalVariableDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclaration.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { DoWhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/DoWhileStatement.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { ForEachStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForEachStatement.ts";
import { ForStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ForStatement.ts";
import { IfElseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfElseStatement.ts";
import { IfStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfStatement.ts";
import { LambdaExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LambdaExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { SwitchStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import { SynchronizedStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/SynchronizedStatement.ts";
import { TryStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import { SearchLocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SearchLocalVariableVisitor.ts";
import { SearchUndeclaredLocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SearchUndeclaredLocalVariableVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

const type = new GenericType("T");

function variable(name: string, declared = false): GenericLocalVariable {
  return new GenericLocalVariable(1, declared ? 0 : 1, type, name);
}

function reference(
  localVariable: AbstractLocalVariable,
): ClassFileLocalVariableReferenceExpression {
  return new ClassFileLocalVariableReferenceExpression(1, 1, localVariable);
}

function assignment(
  localVariable: AbstractLocalVariable,
  right: Expression = new IntegerConstantExpression(PrimitiveType.TYPE_INT, 0),
  operator = "=",
): BinaryOperatorExpression {
  return new BinaryOperatorExpression(
    1,
    type,
    reference(localVariable),
    operator,
    right,
    1,
  );
}

function names(values: Set<AbstractLocalVariable>): string[] {
  return [...values].map((value) => value.getName() ?? "null").sort();
}

class RecordingSearchUndeclaredLocalVariableVisitor extends SearchUndeclaredLocalVariableVisitor {
  public readonly events: string[] = [];

  public override init(): void {
    super.init();
    this.events.length = 0;
  }

  public override visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpression,
  ): void {
    const referenceExpression = expression as ClassFileLocalVariableReferenceExpression;
    const localVariable = referenceExpression.getLocalVariable();
    this.events.push(
      `${String(localVariable.getName())}:${this.getVariables().has(localVariable)}`,
    );
  }

  public override visitIntegerConstantExpression(
    _expression: IntegerConstantExpression,
  ): void {
    this.events.push("integer");
  }
}

test("SearchLocalVariableVisitor retains and clears one identity set while collecting undeclared references", () => {
  const first = variable("first");
  const second = variable("second");
  const declared = variable("declared", true);
  const visitor = new SearchLocalVariableVisitor();
  const liveSet = visitor.getVariables();

  new Expressions([
    reference(first),
    reference(first),
    reference(second),
    reference(declared),
  ]).accept(visitor);

  assert.equal(visitor.getVariables(), liveSet);
  assert.deepEqual(names(liveSet), ["first", "second"]);

  visitor.init();
  assert.equal(visitor.getVariables(), liveSet);
  assert.deepEqual([...liveSet], []);

  const plain = new LocalVariableReferenceExpression(type, "plain");
  assertJavaError(() => plain.accept(visitor), "ClassCastException");

  const nullReference = reference(first);
  nullReference.setLocalVariable(null as unknown as AbstractLocalVariable);
  assertJavaError(() => nullReference.accept(visitor), "NullPointerException");
});

test("SearchLocalVariableVisitor suppresses the source-declared scalar and type traversals", () => {
  class RecordingVisitor extends SearchLocalVariableVisitor {
    public primitiveVisits = 0;
    public genericVisits = 0;

    public override visitPrimitiveType(_type: PrimitiveType): void {
      this.primitiveVisits++;
    }

    public override visitGenericType(_type: GenericType): void {
      this.genericVisits++;
    }
  }

  const visitor = new RecordingVisitor();
  new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1).accept(visitor);
  new TypeArguments([type]).acceptTypeArgumentVisitor(visitor);

  assert.equal(visitor.primitiveVisits, 0);
  assert.equal(visitor.genericVisits, 0);
});

test("SearchUndeclaredLocalVariableVisitor discovers assignment-left variables before traversing both children", () => {
  const first = variable("first");
  const second = variable("second");
  const visitor = new RecordingSearchUndeclaredLocalVariableVisitor();
  const liveSet = visitor.getVariables();
  const nested = assignment(first, assignment(second));

  nested.accept(visitor);

  assert.equal(visitor.getVariables(), liveSet);
  assert.deepEqual(names(liveSet), ["first", "second"]);
  assert.deepEqual(visitor.events, ["first:true", "second:true", "integer"]);

  visitor.init();
  assert.equal(visitor.getVariables(), liveSet);
  assert.deepEqual([...liveSet], []);
  assert.deepEqual(visitor.events, []);

  assignment(first, undefined, "+").accept(visitor);
  assert.deepEqual(names(liveSet), []);
  assert.deepEqual(visitor.events, ["first:false", "integer"]);
});

test("SearchUndeclaredLocalVariableVisitor preserves Java getter call count and order", () => {
  class RecordingBinaryOperatorExpression extends BinaryOperatorExpression {
    public readonly accesses: string[] = [];

    public override getLeftExpression(): Expression {
      this.accesses.push("left");
      return super.getLeftExpression();
    }

    public override getOperator(): string {
      this.accesses.push("operator");
      return super.getOperator();
    }

    public override getRightExpression(): Expression {
      this.accesses.push("right");
      return super.getRightExpression();
    }
  }

  const expression = new RecordingBinaryOperatorExpression(
    1,
    type,
    reference(variable("left")),
    "=",
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 0),
    1,
  );

  expression.accept(new SearchUndeclaredLocalVariableVisitor());

  assert.deepEqual(expression.accesses, [
    "left",
    "operator",
    "left",
    "left",
    "right",
  ]);
});

test("SearchUndeclaredLocalVariableVisitor preserves assignment cast and null failure timing", () => {
  const visitor = new SearchUndeclaredLocalVariableVisitor();
  const plain = new LocalVariableReferenceExpression(type, "plain");
  const expression = new BinaryOperatorExpression(
    1,
    type,
    plain,
    "=",
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 0),
    1,
  );

  assertJavaError(() => expression.accept(visitor), "ClassCastException");

  const localVariable = variable("null");
  const nullReference = reference(localVariable);
  nullReference.setLocalVariable(null as unknown as AbstractLocalVariable);
  const nullExpression = new BinaryOperatorExpression(
    1,
    type,
    nullReference,
    "=",
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 0),
    1,
  );
  assertJavaError(() => nullExpression.accept(visitor), "NullPointerException");
});

test("SearchUndeclaredLocalVariableVisitor visits only the source-selected statement children in order", () => {
  const visitor = new RecordingSearchUndeclaredLocalVariableVisitor();
  const body = (name: string): Statements =>
    new Statements(new ExpressionStatement(assignment(variable(name))));
  const check = (
    statement: { accept(visitor: SearchUndeclaredLocalVariableVisitor): void },
    expected: string[],
  ): void => {
    visitor.init();
    statement.accept(visitor);
    assert.deepEqual(visitor.events.filter((event) => event !== "integer"), expected);
  };

  check(
    new DoWhileStatement(assignment(variable("doCondition")), body("doBody")),
    ["doCondition:true"],
  );
  check(
    new ForEachStatement(type, "item", assignment(variable("eachExpression")), body("eachBody")),
    ["eachExpression:true"],
  );

  const declarationVariable = variable("forDeclaration");
  const declaration = new LocalVariableDeclaration(
    type,
    new LocalVariableDeclarator(
      "value",
      new ExpressionVariableInitializer(assignment(declarationVariable)),
    ),
  );
  check(
    new ForStatement(
      declaration,
      assignment(variable("forCondition")),
      assignment(variable("forUpdate")),
      body("forBody"),
    ),
    ["forDeclaration:true", "forCondition:true", "forUpdate:true"],
  );
  check(
    new ForStatement(
      assignment(variable("forInit")),
      assignment(variable("forCondition2")),
      assignment(variable("forUpdate2")),
      body("forBody2"),
    ),
    ["forInit:true", "forCondition2:true", "forUpdate2:true"],
  );
  check(
    new IfStatement(assignment(variable("ifCondition")), body("ifBody")),
    ["ifCondition:true"],
  );
  check(
    new IfElseStatement(
      assignment(variable("ifElseCondition")),
      body("ifElseThen"),
      body("ifElseElse"),
    ),
    ["ifElseCondition:true"],
  );
  check(
    new LambdaExpressionStatement(assignment(variable("lambdaExpression"))),
    ["lambdaExpression:true"],
  );
  check(
    new SwitchStatement(
      assignment(variable("switchCondition")),
      new DefaultList([
        new SwitchStatement.LabelBlock(SwitchStatement.DEFAULT_LABEL, body("switchBody")),
      ]),
    ),
    ["switchCondition:true"],
  );
  check(
    new SynchronizedStatement(
      assignment(variable("monitor")),
      body("synchronizedBody"),
    ),
    ["monitor:true"],
  );
  check(
    new TryStatement(body("tryBody"), null, body("finallyBody")),
    [],
  );
  check(
    new WhileStatement(assignment(variable("whileCondition")), body("whileBody")),
    ["whileCondition:true"],
  );
});

test("the undeclared-variable visitors expose only their source-defined runtime methods", () => {
  assert.deepEqual(
    Object.getOwnPropertyNames(SearchLocalVariableVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [
      "getVariables",
      "init",
      "visitDiamondTypeArgument",
      "visitGenericType",
      "visitInnerObjectType",
      "visitIntegerConstantExpression",
      "visitLocalVariableReferenceExpression",
      "visitObjectType",
      "visitPrimitiveType",
      "visitTypeArguments",
      "visitWildcardExtendsTypeArgument",
      "visitWildcardSuperTypeArgument",
      "visitWildcardTypeArgument",
    ].sort(),
  );

  assert.deepEqual(
    Object.getOwnPropertyNames(SearchUndeclaredLocalVariableVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [
      "getVariables",
      "init",
      "visitBinaryOperatorExpression",
      "visitDoWhileStatement",
      "visitForEachStatement",
      "visitForStatement",
      "visitIfElseStatement",
      "visitIfStatement",
      "visitLambdaExpressionStatement",
      "visitSwitchStatement",
      "visitSynchronizedStatement",
      "visitTryStatement",
      "visitWhileStatement",
    ].sort(),
  );
});
