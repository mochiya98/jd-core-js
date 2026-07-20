/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import assert from "node:assert/strict";
import test from "node:test";

import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { AbstractLineNumberTypeExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberTypeExpression.ts";
import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { ConstructorReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { MethodReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodReferenceExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

class QualifierExpression extends AbstractLineNumberTypeExpression {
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

  public override visitFieldReferenceExpression(
    _expression: FieldReferenceExpression,
  ): void {
    this.calls.push("field");
  }

  public override visitMethodReferenceExpression(
    _expression: MethodReferenceExpression,
  ): void {
    this.calls.push("method");
  }

  public override visitConstructorReferenceExpression(
    _expression: ConstructorReferenceExpression,
  ): void {
    this.calls.push("constructor");
  }
}

test("FieldReferenceExpression preserves constructors, mutations, text, and dispatch", () => {
  const qualifier = new QualifierExpression(3, ObjectType.TYPE_STRING, "qualifier");
  const replacement = new QualifierExpression(5, PrimitiveType.TYPE_INT, "replacement");
  const implicit = new FieldReferenceExpression(
    PrimitiveType.TYPE_INT,
    qualifier,
    "pkg/Owner",
    "value",
    "I",
  );
  const explicit = new FieldReferenceExpression(
    0x1_0000_0001,
    ObjectType.TYPE_STRING,
    qualifier,
    "pkg/Owner",
    "text",
    "Ljava/lang/String;",
  );

  assert.equal(implicit.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicit.getLineNumber(), 1);
  assert.strictEqual(implicit.getType(), PrimitiveType.TYPE_INT);
  assert.strictEqual(implicit.getExpression(), qualifier);
  assert.equal(implicit.getInternalTypeName(), "pkg/Owner");
  assert.equal(implicit.getName(), "value");
  assert.equal(implicit.getDescriptor(), "I");
  assert.equal(implicit.getPriority(), 0);
  assert.equal(implicit.isFieldReferenceExpression(), true);
  assert.equal(
    implicit.toString(),
    "FieldReferenceExpression{type=PrimitiveType{primitive=int}, expression=qualifier, name=value, descriptor=I}",
  );

  const nullConstructed = new FieldReferenceExpression(
    null as unknown as Type,
    null as unknown as QualifierExpression,
    null as unknown as string,
    null as unknown as string,
    null as unknown as string,
  );
  assert.strictEqual(nullConstructed.getType(), null);
  assert.strictEqual(nullConstructed.getExpression(), null);
  assert.strictEqual(nullConstructed.getInternalTypeName(), null);
  assert.strictEqual(nullConstructed.getName(), null);
  assert.strictEqual(nullConstructed.getDescriptor(), null);
  assert.equal(
    nullConstructed.toString(),
    "FieldReferenceExpression{type=null, expression=null, name=null, descriptor=null}",
  );

  implicit.setType(ObjectType.TYPE_STRING);
  implicit.setExpression(replacement);
  implicit.setName("renamed");

  assert.strictEqual(implicit.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(implicit.getExpression(), replacement);
  assert.equal(implicit.getName(), "renamed");
  assert.equal(
    implicit.toString(),
    "FieldReferenceExpression{type=ObjectType{java/lang/String}, expression=replacement, name=renamed, descriptor=I}",
  );

  implicit.setType(null as unknown as Type);
  implicit.setExpression(null as unknown as QualifierExpression);
  implicit.setName(null as unknown as string);
  assert.equal(
    implicit.toString(),
    "FieldReferenceExpression{type=null, expression=null, name=null, descriptor=I}",
  );

  const visitor = new TrackingVisitor();
  implicit.accept(visitor);
  assert.deepEqual(visitor.calls, ["field"]);
});

test("MethodReferenceExpression preserves constructors, qualifier mutation, and dispatch", () => {
  const qualifier = new QualifierExpression(7, ObjectType.TYPE_STRING, "receiver");
  const replacement = new QualifierExpression(9, ObjectType.TYPE_OBJECT, "replacement");
  const implicit = new MethodReferenceExpression(
    ObjectType.TYPE_STRING,
    qualifier,
    "pkg/Owner",
    "parse",
    "()Ljava/lang/String;",
  );
  const explicit = new MethodReferenceExpression(
    0xffff_ffff,
    PrimitiveType.TYPE_INT,
    qualifier,
    "pkg/Owner",
    "size",
    "()I",
  );

  assert.equal(implicit.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicit.getLineNumber(), -1);
  assert.strictEqual(implicit.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(implicit.getExpression(), qualifier);
  assert.equal(implicit.getInternalTypeName(), "pkg/Owner");
  assert.equal(implicit.getName(), "parse");
  assert.equal(implicit.getDescriptor(), "()Ljava/lang/String;");
  assert.equal(implicit.getPriority(), 0);
  assert.equal(implicit.isMethodInvocationExpression(), false);

  const nullConstructed = new MethodReferenceExpression(
    null as unknown as Type,
    null as unknown as QualifierExpression,
    null as unknown as string,
    null as unknown as string,
    null as unknown as string,
  );
  assert.strictEqual(nullConstructed.getType(), null);
  assert.strictEqual(nullConstructed.getExpression(), null);
  assert.strictEqual(nullConstructed.getInternalTypeName(), null);
  assert.strictEqual(nullConstructed.getName(), null);
  assert.strictEqual(nullConstructed.getDescriptor(), null);

  implicit.setType(PrimitiveType.TYPE_INT);
  implicit.setExpression(replacement);
  assert.strictEqual(implicit.getType(), PrimitiveType.TYPE_INT);
  assert.strictEqual(implicit.getExpression(), replacement);

  const visitor = new TrackingVisitor();
  implicit.accept(visitor);
  assert.deepEqual(visitor.calls, ["method"]);
});

test("ConstructorReferenceExpression preserves object-type identity and dispatch", () => {
  const objectType = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const implicit = new ConstructorReferenceExpression(
    ObjectType.TYPE_OBJECT,
    objectType,
    "()V",
  );
  const explicit = new ConstructorReferenceExpression(
    0x1_0000_0002,
    ObjectType.TYPE_STRING,
    objectType,
    "(I)V",
  );

  assert.equal(implicit.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicit.getLineNumber(), 2);
  assert.strictEqual(implicit.getType(), ObjectType.TYPE_OBJECT);
  assert.strictEqual(implicit.getObjectType(), objectType);
  assert.equal(implicit.getDescriptor(), "()V");
  assert.equal(implicit.getPriority(), 0);
  assert.equal(implicit.isConstructorInvocationExpression(), false);

  const nullConstructed = new ConstructorReferenceExpression(
    null as unknown as Type,
    null as unknown as ObjectType,
    null as unknown as string,
  );
  assert.strictEqual(nullConstructed.getType(), null);
  assert.strictEqual(nullConstructed.getObjectType(), null);
  assert.strictEqual(nullConstructed.getDescriptor(), null);

  implicit.setType(PrimitiveType.TYPE_VOID);
  assert.strictEqual(implicit.getType(), PrimitiveType.TYPE_VOID);

  const visitor = new TrackingVisitor();
  implicit.accept(visitor);
  assert.deepEqual(visitor.calls, ["constructor"]);
});
