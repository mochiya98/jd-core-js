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
import { ConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { SuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

class StubExpression extends AbstractLineNumberTypeExpression {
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

  public override visitMethodInvocationExpression(
    _expression: MethodInvocationExpression,
  ): void {
    this.calls.push("method");
  }

  public override visitConstructorInvocationExpression(
    _expression: ConstructorInvocationExpression,
  ): void {
    this.calls.push("constructor");
  }

  public override visitSuperConstructorInvocationExpression(
    _expression: SuperConstructorInvocationExpression,
  ): void {
    this.calls.push("super");
  }
}

test("MethodInvocationExpression preserves all constructors, Java null defaults, mutation, text, and dispatch", () => {
  const qualifier = new StubExpression(3, ObjectType.TYPE_STRING, "receiver");
  const replacementQualifier = new StubExpression(
    5,
    ObjectType.TYPE_OBJECT,
    "replacement",
  );
  const parameters = new StubExpression(7, PrimitiveType.TYPE_INT, "parameter");
  const replacementParameters = new StubExpression(
    9,
    PrimitiveType.TYPE_LONG,
    "replacementParameter",
  );

  const implicit = new MethodInvocationExpression(
    PrimitiveType.TYPE_INT,
    qualifier,
    "pkg/Owner",
    "size",
    "()I",
  );
  const explicit = new MethodInvocationExpression(
    0x1_0000_0001,
    ObjectType.TYPE_STRING,
    qualifier,
    "pkg/Owner",
    "text",
    "()Ljava/lang/String;",
  );
  const implicitWithParameters = new MethodInvocationExpression(
    ObjectType.TYPE_STRING,
    qualifier,
    "pkg/Owner",
    "parse",
    "(I)Ljava/lang/String;",
    parameters,
  );
  const explicitWithParameters = new MethodInvocationExpression(
    0xffff_ffff,
    PrimitiveType.TYPE_VOID,
    qualifier,
    "pkg/Owner",
    "consume",
    "(J)V",
    replacementParameters,
  );

  assert.equal(implicit.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicit.getLineNumber(), 1);
  assert.equal(explicitWithParameters.getLineNumber(), -1);
  assert.strictEqual(implicit.getType(), PrimitiveType.TYPE_INT);
  assert.strictEqual(implicit.getExpression(), qualifier);
  assert.equal(implicit.getInternalTypeName(), "pkg/Owner");
  assert.equal(implicit.getName(), "size");
  assert.equal(implicit.getDescriptor(), "()I");
  assert.strictEqual(implicit.getNonWildcardTypeArguments(), null);
  assert.strictEqual(implicit.getParameters(), null);
  assert.strictEqual(implicitWithParameters.getParameters(), parameters);
  assert.strictEqual(
    explicitWithParameters.getParameters(),
    replacementParameters,
  );
  assert.equal(implicit.getPriority(), 1);
  assert.equal(implicit.isMethodInvocationExpression(), true);
  assert.equal(
    implicit.toString(),
    "MethodInvocationExpression{call receiver . size(()I)}",
  );

  implicit.setType(ObjectType.TYPE_STRING);
  implicit.setExpression(replacementQualifier);
  implicit.setNonWildcardTypeArguments(ObjectType.TYPE_STRING);
  implicit.setParameters(replacementParameters);

  assert.strictEqual(implicit.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(implicit.getExpression(), replacementQualifier);
  assert.strictEqual(
    implicit.getNonWildcardTypeArguments(),
    ObjectType.TYPE_STRING,
  );
  assert.strictEqual(implicit.getParameters(), replacementParameters);
  assert.equal(
    implicit.toString(),
    "MethodInvocationExpression{call replacement . size(()I)}",
  );

  implicit.setNonWildcardTypeArguments(null);
  implicit.setParameters(null);
  assert.strictEqual(implicit.getNonWildcardTypeArguments(), null);
  assert.strictEqual(implicit.getParameters(), null);

  const nullConstructed = new MethodInvocationExpression(
    null as unknown as Type,
    null as unknown as Expression,
    null as unknown as string,
    null as unknown as string,
    null as unknown as string,
  );
  assert.strictEqual(nullConstructed.getType(), null);
  assert.strictEqual(nullConstructed.getExpression(), null);
  assert.strictEqual(nullConstructed.getInternalTypeName(), null);
  assert.strictEqual(nullConstructed.getName(), null);
  assert.strictEqual(nullConstructed.getDescriptor(), null);
  assert.strictEqual(nullConstructed.getNonWildcardTypeArguments(), null);
  assert.strictEqual(nullConstructed.getParameters(), null);
  assert.equal(
    nullConstructed.toString(),
    "MethodInvocationExpression{call null . null(null)}",
  );

  const visitor = new TrackingVisitor();
  implicit.accept(visitor);
  assert.deepEqual(visitor.calls, ["method"]);
});

test("ConstructorInvocationExpression preserves void type, identity, mutation, text, and dispatch", () => {
  const objectType = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const parameters = new StubExpression(11, PrimitiveType.TYPE_INT, "parameter");
  const replacement = new StubExpression(13, PrimitiveType.TYPE_LONG, "replacement");
  const implicit = new ConstructorInvocationExpression(
    objectType,
    "(I)V",
    parameters,
  );
  const explicit = new ConstructorInvocationExpression(
    0x1_0000_0002,
    objectType,
    "(J)V",
    replacement,
  );

  assert.equal(implicit.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicit.getLineNumber(), 2);
  assert.strictEqual(implicit.getType(), PrimitiveType.TYPE_VOID);
  assert.strictEqual(implicit.getObjectType(), objectType);
  assert.equal(implicit.getDescriptor(), "(I)V");
  assert.strictEqual(implicit.getParameters(), parameters);
  assert.equal(implicit.getPriority(), 1);
  assert.equal(implicit.isConstructorInvocationExpression(), true);
  assert.equal(implicit.isSuperConstructorInvocationExpression(), false);
  assert.equal(
    implicit.toString(),
    "ConstructorInvocationExpression{call this((I)V)}",
  );

  implicit.setType(ObjectType.TYPE_STRING);
  implicit.setParameters(replacement);
  assert.strictEqual(implicit.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(implicit.getParameters(), replacement);
  implicit.setParameters(null);
  assert.strictEqual(implicit.getParameters(), null);

  const nullDescriptor = new ConstructorInvocationExpression(
    null as unknown as ObjectType,
    null as unknown as string,
    null,
  );
  assert.strictEqual(nullDescriptor.getType(), PrimitiveType.TYPE_VOID);
  assert.strictEqual(nullDescriptor.getObjectType(), null);
  assert.strictEqual(nullDescriptor.getDescriptor(), null);
  assert.strictEqual(nullDescriptor.getParameters(), null);
  assert.equal(
    nullDescriptor.toString(),
    "ConstructorInvocationExpression{call this(null)}",
  );

  const visitor = new TrackingVisitor();
  implicit.accept(visitor);
  assert.deepEqual(visitor.calls, ["constructor"]);
});

test("SuperConstructorInvocationExpression preserves void type, identity, mutation, text, and dispatch", () => {
  const objectType = new ObjectType("pkg/Super", "pkg.Super", "Super");
  const parameters = new StubExpression(15, PrimitiveType.TYPE_INT, "parameter");
  const replacement = new StubExpression(17, PrimitiveType.TYPE_LONG, "replacement");
  const implicit = new SuperConstructorInvocationExpression(
    objectType,
    "(I)V",
    parameters,
  );
  const explicit = new SuperConstructorInvocationExpression(
    0xffff_ffff,
    objectType,
    "(J)V",
    replacement,
  );

  assert.equal(implicit.getLineNumber(), UNKNOWN_LINE_NUMBER);
  assert.equal(explicit.getLineNumber(), -1);
  assert.strictEqual(implicit.getType(), PrimitiveType.TYPE_VOID);
  assert.strictEqual(implicit.getObjectType(), objectType);
  assert.equal(implicit.getDescriptor(), "(I)V");
  assert.strictEqual(implicit.getParameters(), parameters);
  assert.equal(implicit.getPriority(), 1);
  assert.equal(implicit.isConstructorInvocationExpression(), false);
  assert.equal(implicit.isSuperConstructorInvocationExpression(), true);
  assert.equal(
    implicit.toString(),
    "SuperConstructorInvocationExpression{call super((I)V)}",
  );

  implicit.setType(ObjectType.TYPE_STRING);
  implicit.setParameters(replacement);
  assert.strictEqual(implicit.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(implicit.getParameters(), replacement);
  implicit.setParameters(null);
  assert.strictEqual(implicit.getParameters(), null);

  const nullDescriptor = new SuperConstructorInvocationExpression(
    null as unknown as ObjectType,
    null as unknown as string,
    null,
  );
  assert.strictEqual(nullDescriptor.getType(), PrimitiveType.TYPE_VOID);
  assert.strictEqual(nullDescriptor.getObjectType(), null);
  assert.strictEqual(nullDescriptor.getDescriptor(), null);
  assert.strictEqual(nullDescriptor.getParameters(), null);
  assert.equal(
    nullDescriptor.toString(),
    "SuperConstructorInvocationExpression{call super(null)}",
  );

  const visitor = new TrackingVisitor();
  implicit.accept(visitor);
  assert.deepEqual(visitor.calls, ["super"]);
});
