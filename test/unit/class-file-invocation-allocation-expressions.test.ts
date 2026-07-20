/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import assert from "node:assert/strict";
import test from "node:test";

import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { AbstractLineNumberTypeExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberTypeExpression.ts";
import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import type { ConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import type { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import type { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import type { SuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { ClassFileConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileMethodInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ClassFileNewExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";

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

  public override visitMethodInvocationExpression(
    _expression: MethodInvocationExpression,
  ): void {
    this.calls.push("method");
  }

  public override visitNewExpression(_expression: NewExpression): void {
    this.calls.push("new");
  }
}

test("converter constructor invocation models retain parameter types and inherited behavior", () => {
  const owner = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const superType = new ObjectType("pkg/Super", "pkg.Super", "Super");
  const parameterTypes = new Types(PrimitiveType.TYPE_INT, ObjectType.TYPE_STRING);
  const replacementTypes = ObjectType.TYPE_OBJECT;
  const parameters = new StubExpression(3, PrimitiveType.TYPE_INT, "parameters");
  const replacementParameters = new StubExpression(
    5,
    PrimitiveType.TYPE_LONG,
    "replacement",
  );

  const constructor = new ClassFileConstructorInvocationExpression(
    0x1_0000_0001,
    owner,
    "(ILjava/lang/String;)V",
    parameterTypes,
    parameters,
  );
  const superConstructor = new ClassFileSuperConstructorInvocationExpression(
    0xffff_ffff,
    superType,
    "(I)V",
    parameterTypes,
    parameters,
  );

  assert.equal(constructor.getLineNumber(), 1);
  assert.strictEqual(constructor.getType(), PrimitiveType.TYPE_VOID);
  assert.strictEqual(constructor.getObjectType(), owner);
  assert.equal(constructor.getDescriptor(), "(ILjava/lang/String;)V");
  assert.strictEqual(constructor.getParameterTypes(), parameterTypes);
  assert.strictEqual(constructor.getParameters(), parameters);
  assert.equal(constructor.getPriority(), 1);
  assert.equal(constructor.isConstructorInvocationExpression(), true);
  assert.equal(constructor.constructor, ClassFileConstructorInvocationExpression);
  assert.equal(
    constructor.toString(),
    "ConstructorInvocationExpression{call this((ILjava/lang/String;)V)}",
  );

  assert.equal(superConstructor.getLineNumber(), -1);
  assert.strictEqual(superConstructor.getType(), PrimitiveType.TYPE_VOID);
  assert.strictEqual(superConstructor.getObjectType(), superType);
  assert.equal(superConstructor.getDescriptor(), "(I)V");
  assert.strictEqual(superConstructor.getParameterTypes(), parameterTypes);
  assert.strictEqual(superConstructor.getParameters(), parameters);
  assert.equal(superConstructor.getPriority(), 1);
  assert.equal(superConstructor.isSuperConstructorInvocationExpression(), true);
  assert.equal(
    superConstructor.constructor,
    ClassFileSuperConstructorInvocationExpression,
  );
  assert.equal(
    superConstructor.toString(),
    "SuperConstructorInvocationExpression{call super((I)V)}",
  );

  constructor.setParameterTypes(replacementTypes);
  constructor.setParameters(replacementParameters);
  superConstructor.setParameterTypes(replacementTypes);
  superConstructor.setParameters(replacementParameters);
  assert.strictEqual(constructor.getParameterTypes(), replacementTypes);
  assert.strictEqual(constructor.getParameters(), replacementParameters);
  assert.strictEqual(superConstructor.getParameterTypes(), replacementTypes);
  assert.strictEqual(superConstructor.getParameters(), replacementParameters);

  constructor.setParameterTypes(null);
  constructor.setParameters(null);
  superConstructor.setParameterTypes(null);
  superConstructor.setParameters(null);
  assert.strictEqual(constructor.getParameterTypes(), null);
  assert.strictEqual(constructor.getParameters(), null);
  assert.strictEqual(superConstructor.getParameterTypes(), null);
  assert.strictEqual(superConstructor.getParameters(), null);

  const nullConstructor = new ClassFileConstructorInvocationExpression(
    7,
    null as unknown as ObjectType,
    null as unknown as string,
    null,
    null,
  );
  const nullSuper = new ClassFileSuperConstructorInvocationExpression(
    9,
    null as unknown as ObjectType,
    null as unknown as string,
    null,
    null,
  );
  assert.strictEqual(nullConstructor.getObjectType(), null);
  assert.strictEqual(nullConstructor.getDescriptor(), null);
  assert.strictEqual(nullConstructor.getParameterTypes(), null);
  assert.strictEqual(nullConstructor.getParameters(), null);
  assert.equal(
    nullConstructor.toString(),
    "ConstructorInvocationExpression{call this(null)}",
  );
  assert.strictEqual(nullSuper.getObjectType(), null);
  assert.strictEqual(nullSuper.getDescriptor(), null);
  assert.strictEqual(nullSuper.getParameterTypes(), null);
  assert.strictEqual(nullSuper.getParameters(), null);
  assert.equal(
    nullSuper.toString(),
    "SuperConstructorInvocationExpression{call super(null)}",
  );

  const visitor = new TrackingVisitor();
  constructor.accept(visitor);
  superConstructor.accept(visitor);
  assert.deepEqual(visitor.calls, ["constructor", "super"]);
});

test("ClassFileMethodInvocationExpression retains generic metadata and mutable bound state", () => {
  const receiver = new StubExpression(11, ObjectType.TYPE_STRING, "receiver");
  const replacementReceiver = new StubExpression(
    13,
    ObjectType.TYPE_OBJECT,
    "replacementReceiver",
  );
  const typeParameters = new TypeParameter("T");
  const parameterTypes = new Types(ObjectType.TYPE_STRING, PrimitiveType.TYPE_INT);
  const replacementTypes = PrimitiveType.TYPE_LONG;
  const parameters = new StubExpression(15, PrimitiveType.TYPE_INT, "parameters");
  const replacementParameters = new StubExpression(
    17,
    PrimitiveType.TYPE_LONG,
    "replacementParameters",
  );

  const expression = new ClassFileMethodInvocationExpression(
    0x1_0000_0002,
    typeParameters,
    ObjectType.TYPE_STRING,
    receiver,
    "pkg/Owner",
    "convert",
    "(I)Ljava/lang/String;",
    parameterTypes,
    parameters,
  );

  assert.equal(expression.getLineNumber(), 2);
  assert.strictEqual(expression.getTypeParameters(), typeParameters);
  assert.strictEqual(expression.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(expression.getExpression(), receiver);
  assert.equal(expression.getInternalTypeName(), "pkg/Owner");
  assert.equal(expression.getName(), "convert");
  assert.equal(expression.getDescriptor(), "(I)Ljava/lang/String;");
  assert.strictEqual(expression.getParameterTypes(), parameterTypes);
  assert.strictEqual(expression.getParameters(), parameters);
  assert.equal(expression.isBound(), false);
  assert.equal(expression.getPriority(), 1);
  assert.equal(expression.isMethodInvocationExpression(), true);
  assert.equal(expression.constructor, ClassFileMethodInvocationExpression);
  assert.equal(
    expression.toString(),
    "MethodInvocationExpression{call receiver . convert((I)Ljava/lang/String;)}",
  );

  expression.setType(PrimitiveType.TYPE_LONG);
  expression.setExpression(replacementReceiver);
  expression.setParameterTypes(replacementTypes);
  expression.setParameters(replacementParameters);
  expression.setBound(true);
  assert.strictEqual(expression.getType(), PrimitiveType.TYPE_LONG);
  assert.strictEqual(expression.getExpression(), replacementReceiver);
  assert.strictEqual(expression.getParameterTypes(), replacementTypes);
  assert.strictEqual(expression.getParameters(), replacementParameters);
  assert.equal(expression.isBound(), true);
  assert.equal(
    expression.toString(),
    "MethodInvocationExpression{call replacementReceiver . convert((I)Ljava/lang/String;)}",
  );

  expression.setParameterTypes(null);
  expression.setParameters(null);
  expression.setBound(false);
  assert.strictEqual(expression.getParameterTypes(), null);
  assert.strictEqual(expression.getParameters(), null);
  assert.equal(expression.isBound(), false);

  const nullExpression = new ClassFileMethodInvocationExpression(
    19,
    null,
    null as unknown as Type,
    null as never,
    null as unknown as string,
    null as unknown as string,
    null as unknown as string,
    null,
    null,
  );
  assert.strictEqual(nullExpression.getTypeParameters(), null);
  assert.strictEqual(nullExpression.getType(), null);
  assert.strictEqual(nullExpression.getExpression(), null);
  assert.strictEqual(nullExpression.getInternalTypeName(), null);
  assert.strictEqual(nullExpression.getName(), null);
  assert.strictEqual(nullExpression.getDescriptor(), null);
  assert.strictEqual(nullExpression.getParameterTypes(), null);
  assert.strictEqual(nullExpression.getParameters(), null);
  assert.equal(nullExpression.isBound(), false);
  assert.equal(
    nullExpression.toString(),
    "MethodInvocationExpression{call null . null(null)}",
  );

  const visitor = new TrackingVisitor();
  expression.accept(visitor);
  assert.deepEqual(visitor.calls, ["method"]);
});

test("ClassFileNewExpression preserves constructor defaults, body identity, ordered set replacement, and bound mutation", () => {
  const type = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const replacementType = new ObjectType(
    "pkg/Replacement",
    "pkg.Replacement",
    "Replacement",
  );
  const body = new BodyDeclaration("pkg/Owner$1", null as never);
  const parameterTypes = new Types(PrimitiveType.TYPE_INT, ObjectType.TYPE_STRING);
  const parameters = new StubExpression(21, PrimitiveType.TYPE_INT, "parameters");

  const plain = new ClassFileNewExpression(0x1_0000_0003, type);
  const anonymous = new ClassFileNewExpression(0xffff_ffff, type, body);
  const preBound = new ClassFileNewExpression(23, type, body, true);

  assert.equal(plain.getLineNumber(), 3);
  assert.strictEqual(plain.getObjectType(), type);
  assert.strictEqual(plain.getType(), type);
  assert.strictEqual(plain.getDescriptor(), null);
  assert.strictEqual(plain.getParameterTypes(), null);
  assert.strictEqual(plain.getParameters(), null);
  assert.strictEqual(plain.getBodyDeclaration(), null);
  assert.equal(plain.isBound(), false);
  assert.equal(plain.getPriority(), 0);
  assert.equal(plain.isNewExpression(), true);
  assert.equal(plain.constructor, ClassFileNewExpression);
  assert.equal(plain.toString(), "ClassFileNewExpression{new ObjectType{pkg/Owner}}");

  assert.equal(anonymous.getLineNumber(), -1);
  assert.strictEqual(anonymous.getBodyDeclaration(), body);
  assert.equal(anonymous.isBound(), false);
  assert.strictEqual(preBound.getBodyDeclaration(), body);
  assert.equal(preBound.isBound(), true);

  plain.set("(ILjava/lang/String;)V", parameterTypes, parameters);
  assert.equal(plain.getDescriptor(), "(ILjava/lang/String;)V");
  assert.strictEqual(plain.getParameterTypes(), parameterTypes);
  assert.strictEqual(plain.getParameters(), parameters);

  plain.setType(replacementType);
  plain.setBound(true);
  assert.strictEqual(plain.getObjectType(), replacementType);
  assert.strictEqual(plain.getType(), replacementType);
  assert.equal(plain.isBound(), true);
  assert.equal(
    plain.toString(),
    "ClassFileNewExpression{new ObjectType{pkg/Replacement}}",
  );

  plain.set(null as unknown as string, null, null);
  plain.setBound(false);
  assert.strictEqual(plain.getDescriptor(), null);
  assert.strictEqual(plain.getParameterTypes(), null);
  assert.strictEqual(plain.getParameters(), null);
  assert.equal(plain.isBound(), false);

  const nullExpression = new ClassFileNewExpression(
    25,
    null as unknown as ObjectType,
    null,
    true,
  );
  assert.strictEqual(nullExpression.getObjectType(), null);
  assert.strictEqual(nullExpression.getType(), null);
  assert.strictEqual(nullExpression.getDescriptor(), null);
  assert.strictEqual(nullExpression.getParameterTypes(), null);
  assert.strictEqual(nullExpression.getParameters(), null);
  assert.strictEqual(nullExpression.getBodyDeclaration(), null);
  assert.equal(nullExpression.isBound(), true);
  assert.equal(nullExpression.toString(), "ClassFileNewExpression{new null}");

  const visitor = new TrackingVisitor();
  plain.accept(visitor);
  assert.deepEqual(visitor.calls, ["new"]);
});
