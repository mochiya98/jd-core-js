/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import assert from "node:assert/strict";
import test from "node:test";

import { AbstractLineNumberTypeExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberTypeExpression.ts";
import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { TernaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TernaryOperatorExpression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

class OperandExpression extends AbstractLineNumberTypeExpression {
  private readonly text: string;

  public constructor(lineNumber: number, type: Type, text: string) {
    super(lineNumber, type);
    this.text = text;
  }

  public override accept(_visitor: ExpressionVisitor): void {}

  public override toString(): string {
    return this.text;
  }
}

class TrackingVisitor extends AbstractNopExpressionVisitor {
  public readonly calls: string[] = [];

  public override visitBinaryOperatorExpression(
    _expression: BinaryOperatorExpression,
  ): void {
    this.calls.push("binary");
  }

  public override visitTernaryOperatorExpression(
    _expression: TernaryOperatorExpression,
  ): void {
    this.calls.push("ternary");
  }
}

function expectJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("BinaryOperatorExpression preserves fields, signed integers, mutation, text, and dispatch", () => {
  const left = new OperandExpression(3, PrimitiveType.TYPE_INT, "left");
  const right = new OperandExpression(5, PrimitiveType.TYPE_LONG, "right");
  const replacementLeft = new OperandExpression(7, PrimitiveType.TYPE_FLOAT, "newLeft");
  const replacementRight = new OperandExpression(9, PrimitiveType.TYPE_DOUBLE, "newRight");
  const expression = new BinaryOperatorExpression(
    0x1_0000_0001,
    PrimitiveType.TYPE_BOOLEAN,
    left,
    "+",
    right,
    0xffff_ffff,
  );

  assert.equal(expression.getLineNumber(), 1);
  assert.strictEqual(expression.getType(), PrimitiveType.TYPE_BOOLEAN);
  assert.strictEqual(expression.getLeftExpression(), left);
  assert.equal(expression.getOperator(), "+");
  assert.strictEqual(expression.getRightExpression(), right);
  assert.equal(expression.getPriority(), -1);
  assert.equal(expression.isBinaryOperatorExpression(), true);
  assert.equal(expression.toString(), "BinaryOperatorExpression{left + right}");

  expression.setType(ObjectType.TYPE_STRING);
  expression.setLeftExpression(replacementLeft);
  expression.setOperator(null as unknown as string);
  expression.setRightExpression(replacementRight);
  expression.setPriority(0x1_0000_0010);

  assert.strictEqual(expression.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(expression.getLeftExpression(), replacementLeft);
  assert.equal(expression.getOperator(), null);
  assert.strictEqual(expression.getRightExpression(), replacementRight);
  assert.equal(expression.getPriority(), 16);
  assert.equal(
    expression.toString(),
    "BinaryOperatorExpression{newLeft null newRight}",
  );

  let orderingExpression: BinaryOperatorExpression;
  const mutatingRight = new (class extends OperandExpression {
    public override toString(): string {
      orderingExpression.setOperator("changed");
      return "right";
    }
  })(23, PrimitiveType.TYPE_INT, "unused");
  orderingExpression = new BinaryOperatorExpression(
    25,
    PrimitiveType.TYPE_INT,
    left,
    "before",
    mutatingRight,
    6,
  );
  assert.equal(
    orderingExpression.toString(),
    "BinaryOperatorExpression{left before right}",
  );
  assert.equal(orderingExpression.getOperator(), "changed");

  expression.setLeftExpression(null as unknown as OperandExpression);
  expectJavaError(() => expression.toString(), "NullPointerException");
  expression.setLeftExpression(replacementLeft);
  expression.setRightExpression(null as unknown as OperandExpression);
  expectJavaError(() => expression.toString(), "NullPointerException");

  const visitor = new TrackingVisitor();
  expression.accept(visitor);
  assert.deepEqual(visitor.calls, ["binary"]);
});

test("TernaryOperatorExpression preserves constructor defaults, fields, mutation, text, and dispatch", () => {
  const condition = new OperandExpression(11, PrimitiveType.TYPE_BOOLEAN, "condition");
  const trueExpression = new OperandExpression(13, PrimitiveType.TYPE_INT, "yes");
  const falseExpression = new OperandExpression(15, PrimitiveType.TYPE_INT, "no");
  const replacementCondition = new OperandExpression(17, PrimitiveType.TYPE_BOOLEAN, "next");
  const replacementTrue = new OperandExpression(19, ObjectType.TYPE_STRING, "leftBranch");
  const replacementFalse = new OperandExpression(21, ObjectType.TYPE_STRING, "rightBranch");

  const implicit = new TernaryOperatorExpression(
    PrimitiveType.TYPE_INT,
    condition,
    trueExpression,
    falseExpression,
  );
  const explicit = new TernaryOperatorExpression(
    0xffff_ffff,
    PrimitiveType.TYPE_INT,
    condition,
    trueExpression,
    falseExpression,
  );

  assert.equal(implicit.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicit.getLineNumber(), -1);
  assert.strictEqual(implicit.getType(), PrimitiveType.TYPE_INT);
  assert.strictEqual(implicit.getCondition(), condition);
  assert.strictEqual(implicit.getTrueExpression(), trueExpression);
  assert.strictEqual(implicit.getFalseExpression(), falseExpression);
  assert.equal(implicit.getPriority(), 15);
  assert.equal(implicit.isTernaryOperatorExpression(), true);
  assert.equal(
    implicit.toString(),
    "TernaryOperatorExpression{condition ? yes : no}",
  );

  implicit.setType(ObjectType.TYPE_STRING);
  implicit.setCondition(replacementCondition);
  implicit.setTrueExpression(replacementTrue);
  implicit.setFalseExpression(replacementFalse);

  assert.strictEqual(implicit.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(implicit.getCondition(), replacementCondition);
  assert.strictEqual(implicit.getTrueExpression(), replacementTrue);
  assert.strictEqual(implicit.getFalseExpression(), replacementFalse);
  assert.equal(
    implicit.toString(),
    "TernaryOperatorExpression{next ? leftBranch : rightBranch}",
  );

  implicit.setCondition(null as unknown as OperandExpression);
  implicit.setTrueExpression(null as unknown as OperandExpression);
  implicit.setFalseExpression(null as unknown as OperandExpression);
  assert.equal(
    implicit.toString(),
    "TernaryOperatorExpression{null ? null : null}",
  );

  const visitor = new TrackingVisitor();
  implicit.accept(visitor);
  assert.deepEqual(visitor.calls, ["ternary"]);
});
