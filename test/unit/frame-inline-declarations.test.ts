import assert from "node:assert/strict";
import test from "node:test";

import { ArrayVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NewInitializedArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewInitializedArray.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { LocalVariableDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { ClassFileLocalVariableDeclarator } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileLocalVariableDeclarator.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileForStatement } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileForStatement.ts";
import { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import type { LocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableVisitor.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";

class InspectableFrame extends Frame {
  public runCreateInlineDeclarations(): void {
    this.createInlineDeclarations();
  }

  public runSplitMultiAssignment(
    toOffset: number,
    variables: Set<AbstractLocalVariable>,
    expressions: Expressions,
    expression: Expression,
  ): Expression {
    return this.splitMultiAssignment(
      toOffset,
      variables,
      expressions,
      expression,
    );
  }
}

class ProbeLocalVariable extends AbstractLocalVariable {
  private readonly type: Type;

  public constructor(index: number, offset: number, type: Type, name: string) {
    super(index, offset, name);
    this.type = type;
  }

  public override getType(): Type {
    return this.type;
  }

  public override getDimension(): number {
    return this.type.getDimension();
  }

  public override accept(_visitor: LocalVariableVisitor): void {}

  public override isAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    _value: Type | AbstractLocalVariable,
  ): boolean {
    return false;
  }

  public override typeOnRight(
    _typeBounds: Map<string, BaseType>,
    _type: Type,
  ): void {}

  public override typeOnLeft(
    _typeBounds: Map<string, BaseType>,
    _type: Type,
  ): void {}

  public override variableOnRight(
    _typeBounds: Map<string, BaseType>,
    _variable: AbstractLocalVariable,
  ): void {}

  public override variableOnLeft(
    _typeBounds: Map<string, BaseType>,
    _variable: AbstractLocalVariable,
  ): void {}
}

function assignment(
  lineNumber: number,
  left: Expression,
  right: Expression,
): BinaryOperatorExpression {
  return new BinaryOperatorExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    left,
    "=",
    right,
    16,
  );
}

function declaratorAt(
  statements: Statements,
  index: number,
): ClassFileLocalVariableDeclarator {
  const statement = statements.get(index);
  assert.ok(statement instanceof LocalVariableDeclarationStatement);
  const declarator = statement.getLocalVariableDeclarators();
  assert.ok(declarator instanceof ClassFileLocalVariableDeclarator);
  return declarator;
}

test("Frame splits right-recursive assignments into inline declarations", () => {
  const statements = new Statements();
  const frame = new InspectableFrame(null, statements);
  const leftVariable = new PrimitiveLocalVariable(
    1,
    1,
    PrimitiveType.TYPE_INT,
    "left",
  );
  const rightVariable = new PrimitiveLocalVariable(
    5,
    1,
    PrimitiveType.TYPE_INT,
    "right",
  );
  frame.addLocalVariable(leftVariable);
  frame.addLocalVariable(rightVariable);

  const leftReference = new ClassFileLocalVariableReferenceExpression(
    10,
    2,
    leftVariable,
  );
  const rightReference = new ClassFileLocalVariableReferenceExpression(
    10,
    3,
    rightVariable,
  );
  const value = new IntegerConstantExpression(10, PrimitiveType.TYPE_INT, 7);
  const nestedAssignment = assignment(10, rightReference, value);
  const outerAssignment = assignment(10, leftReference, nestedAssignment);
  statements.add(new ExpressionStatement(outerAssignment));

  frame.runCreateInlineDeclarations();

  assert.equal(statements.size(), 2);
  const firstDeclarator = declaratorAt(statements, 0);
  const secondDeclarator = declaratorAt(statements, 1);
  assert.equal(firstDeclarator.getLocalVariable(), rightVariable);
  assert.equal(secondDeclarator.getLocalVariable(), leftVariable);

  const firstInitializer = firstDeclarator.getVariableInitializer();
  const secondInitializer = secondDeclarator.getVariableInitializer();
  assert.ok(firstInitializer instanceof ExpressionVariableInitializer);
  assert.ok(secondInitializer instanceof ExpressionVariableInitializer);
  assert.equal(firstInitializer.getExpression(), value);
  assert.equal(secondInitializer.getExpression(), rightReference);
  assert.equal(leftVariable.isDeclared(), true);
  assert.equal(rightVariable.isDeclared(), true);
});

test("Frame inserts unmatched inline declarations before the current statement in slot order", () => {
  const statements = new Statements();
  const frame = new InspectableFrame(null, statements);
  const low = new PrimitiveLocalVariable(2, 1, PrimitiveType.TYPE_INT, "low");
  const high = new PrimitiveLocalVariable(9, 1, PrimitiveType.TYPE_INT, "high");
  const foreign = new PrimitiveLocalVariable(
    1,
    1,
    PrimitiveType.TYPE_INT,
    "foreign",
  );
  frame.addLocalVariable(high);
  frame.addLocalVariable(low);
  frame.addLocalVariable(foreign);
  foreign.setFrame(new InspectableFrame(null, new Statements()));

  const lowAssignment = assignment(
    20,
    new ClassFileLocalVariableReferenceExpression(20, 2, low),
    new IntegerConstantExpression(20, PrimitiveType.TYPE_INT, 1),
  );
  const highAssignment = assignment(
    20,
    new ClassFileLocalVariableReferenceExpression(20, 3, high),
    new IntegerConstantExpression(20, PrimitiveType.TYPE_INT, 2),
  );
  const foreignAssignment = assignment(
    20,
    new ClassFileLocalVariableReferenceExpression(20, 4, foreign),
    new IntegerConstantExpression(20, PrimitiveType.TYPE_INT, 3),
  );
  const sum = new BinaryOperatorExpression(
    20,
    PrimitiveType.TYPE_INT,
    highAssignment,
    "+",
    new BinaryOperatorExpression(
      20,
      PrimitiveType.TYPE_INT,
      foreignAssignment,
      "+",
      lowAssignment,
      6,
    ),
    6,
  );
  const originalStatement = new ExpressionStatement(sum);
  statements.add(originalStatement);

  frame.runCreateInlineDeclarations();

  assert.equal(statements.size(), 3);
  assert.equal(declaratorAt(statements, 0).getLocalVariable(), low);
  assert.equal(declaratorAt(statements, 1).getLocalVariable(), high);
  assert.equal(statements.get(2), originalStatement);
  assert.equal(low.isDeclared(), true);
  assert.equal(high.isDeclared(), true);
  assert.equal(foreign.isDeclared(), false);
});

test("Frame splitMultiAssignment preserves the unsplit right branch beyond the offset gate", () => {
  const frame = new InspectableFrame(null, new Statements());
  const left = new PrimitiveLocalVariable(1, 1, PrimitiveType.TYPE_INT, "left");
  const right = new PrimitiveLocalVariable(2, 1, PrimitiveType.TYPE_INT, "right");
  left.setToOffset(4, true);
  right.setToOffset(9, true);
  const leftReference = new ClassFileLocalVariableReferenceExpression(30, 1, left);
  const rightReference = new ClassFileLocalVariableReferenceExpression(30, 2, right);
  const value = new IntegerConstantExpression(30, PrimitiveType.TYPE_INT, 4);
  const nested = assignment(30, rightReference, value);
  const outer = assignment(30, leftReference, nested);
  const expressions = new Expressions();

  const result = frame.runSplitMultiAssignment(
    5,
    new Set([left, right]),
    expressions,
    outer,
  );

  assert.equal(result, leftReference);
  assert.equal(expressions.size(), 1);
  assert.equal(expressions.getFirst(), outer);
  assert.equal(outer.getRightExpression(), nested);
});

test("Frame preserves Java initialized-array initializer selection", () => {
  const rawType = new ObjectType("p/Value", "p.Value", "Value", 1);
  const genericType = new ObjectType(
    "p/Value",
    "p.Value",
    "Value",
    ObjectType.TYPE_STRING,
    1,
  );

  for (const [type, wrapped] of [
    [rawType, false],
    [genericType, true],
  ] as const) {
    const statements = new Statements();
    const frame = new InspectableFrame(null, statements);
    const variable = new ProbeLocalVariable(0, 1, type, wrapped ? "generic" : "raw");
    frame.addLocalVariable(variable);
    const reference = new ClassFileLocalVariableReferenceExpression(40, 1, variable);
    const arrayInitializer = new ArrayVariableInitializer(type);
    const newArray = new NewInitializedArray(40, type, arrayInitializer);
    statements.add(new ExpressionStatement(assignment(40, reference, newArray)));

    frame.runCreateInlineDeclarations();

    const initializer = declaratorAt(statements, 0).getVariableInitializer();
    if (wrapped) {
      assert.ok(initializer instanceof ExpressionVariableInitializer);
      assert.equal(initializer.getExpression(), newArray);
    } else {
      assert.equal(initializer, arrayInitializer);
    }
  }
});

test("Frame converts a single eligible for initializer into a declaration", () => {
  const statements = new Statements();
  const frame = new InspectableFrame(null, statements);
  const variable = new PrimitiveLocalVariable(
    3,
    1,
    PrimitiveType.TYPE_INT,
    "index",
  );
  variable.setToOffset(20, true);
  frame.addLocalVariable(variable);
  const reference = new ClassFileLocalVariableReferenceExpression(
    50,
    2,
    variable,
  );
  const value = new IntegerConstantExpression(50, PrimitiveType.TYPE_INT, 0);
  const init = assignment(50, reference, value);
  const forStatement = new ClassFileForStatement(
    1,
    20,
    init,
    null,
    null,
    null,
  );
  statements.add(forStatement);

  frame.runCreateInlineDeclarations();

  const declaration = forStatement.getDeclaration();
  assert.notEqual(declaration, null);
  assert.equal(declaration?.getType(), PrimitiveType.TYPE_INT);
  const declarator = declaration?.getLocalVariableDeclarators();
  assert.ok(declarator instanceof ClassFileLocalVariableDeclarator);
  assert.equal(declarator.getLocalVariable(), variable);
  const initializer = declarator.getVariableInitializer();
  assert.ok(initializer instanceof ExpressionVariableInitializer);
  assert.equal(initializer.getExpression(), value);
  assert.equal(forStatement.getInit(), null);
  assert.equal(variable.isDeclared(), true);
});
