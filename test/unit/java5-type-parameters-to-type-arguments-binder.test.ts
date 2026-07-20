/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import assert from "node:assert/strict";
import test from "node:test";

import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { Java5TypeParametersToTypeArgumentsBinder } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/Java5TypeParametersToTypeArgumentsBinder.ts";
import { MethodTypes, TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";

function declaration(
  flags = 0,
): ClassFileConstructorOrMethodDeclaration {
  const bindings = new Map();
  const typeBounds = new Map();

  return {
    getFlags: () => flags,
    getBindings: () => bindings,
    getTypeBounds: () => typeBounds,
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

test("Java 5 binder constructs method invocations with a shallow parameter-type clone", () => {
  const binder = new Java5TypeParametersToTypeArgumentsBinder(
    new TypeMaker(new MemoryLoader()),
    "pkg/Owner",
    declaration(),
  );
  const methodTypes = new MethodTypes();
  const parameterTypes = new Types(
    PrimitiveType.TYPE_INT,
    ObjectType.TYPE_STRING,
  );
  methodTypes.parameterTypes = parameterTypes;
  methodTypes.returnedType = ObjectType.TYPE_STRING;

  const expression = binder.newMethodInvocationExpression(
    0x1_0000_0001,
    NoExpression.NO_EXPRESSION,
    ObjectType.TYPE_OBJECT,
    "value",
    "(I)Ljava/lang/String;",
    methodTypes,
    NoExpression.NO_EXPRESSION,
  );

  assert.equal(expression.getLineNumber(), 1);
  assert.strictEqual(expression.getType(), ObjectType.TYPE_STRING);
  assert.notStrictEqual(expression.getParameterTypes(), parameterTypes);
  assert.strictEqual(expression.getParameters(), NoExpression.NO_EXPRESSION);
});
