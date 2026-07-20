/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { ClassFileConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileMethodInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ClassFileNewExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { JavaTypeParametersToTypeArgumentsBinder } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/JavaTypeParametersToTypeArgumentsBinder.ts";
import { MethodTypes } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class CloneProbeBinder extends JavaTypeParametersToTypeArgumentsBinder {
  public static copy(parameterTypes: BaseType | null): BaseType | null {
    return this.clone(parameterTypes);
  }
}

test("pre-Java-5 binder normalizes and shallow-copies parameter type lists", () => {
  assert.equal(CloneProbeBinder.copy(null), null);
  assert.strictEqual(
    CloneProbeBinder.copy(PrimitiveType.TYPE_INT),
    PrimitiveType.TYPE_INT,
  );
  assert.equal(CloneProbeBinder.copy(new Types()), null);

  const singleton = new Types([ObjectType.TYPE_STRING]);
  assert.strictEqual(CloneProbeBinder.copy(singleton), ObjectType.TYPE_STRING);

  const source = new Types(PrimitiveType.TYPE_INT, ObjectType.TYPE_STRING);
  const copied = CloneProbeBinder.copy(source);
  assert.ok(copied instanceof Types);
  assert.notStrictEqual(copied, source);
  assert.strictEqual(copied.get(0), PrimitiveType.TYPE_INT);
  assert.strictEqual(copied.get(1), ObjectType.TYPE_STRING);

  source.add(ObjectType.TYPE_OBJECT);
  assert.equal(copied.size(), 2);

  const nullableSingleton = new Types([
    null as unknown as typeof PrimitiveType.TYPE_INT,
  ]);
  assert.equal(CloneProbeBinder.copy(nullableSingleton), null);
});

test("pre-Java-5 binder constructs invocation and field models from direct collaborators", () => {
  const binder = new JavaTypeParametersToTypeArgumentsBinder();
  const owner = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const receiver = NoExpression.NO_EXPRESSION;
  const parameters = NoExpression.NO_EXPRESSION;
  const typeParameters = new TypeParameter("T");
  const parameterTypes = new Types(
    PrimitiveType.TYPE_INT,
    ObjectType.TYPE_STRING,
  );
  const methodTypes = new MethodTypes();
  methodTypes.typeParameters = typeParameters;
  methodTypes.parameterTypes = parameterTypes;
  methodTypes.returnedType = ObjectType.TYPE_STRING;

  const constructor = binder.newConstructorInvocationExpression(
    0x1_0000_0001,
    owner,
    "(ILjava/lang/String;)V",
    methodTypes,
    parameters,
  );
  assert.ok(constructor instanceof ClassFileConstructorInvocationExpression);
  assert.equal(constructor.getLineNumber(), 1);
  assert.strictEqual(constructor.getObjectType(), owner);
  assert.equal(constructor.getDescriptor(), "(ILjava/lang/String;)V");
  assert.strictEqual(constructor.getParameters(), parameters);
  assert.ok(constructor.getParameterTypes() instanceof Types);
  assert.notStrictEqual(constructor.getParameterTypes(), parameterTypes);

  const superConstructor = binder.newSuperConstructorInvocationExpression(
    0xffff_ffff,
    owner,
    "(I)V",
    methodTypes,
    parameters,
  );
  assert.ok(superConstructor instanceof ClassFileSuperConstructorInvocationExpression);
  assert.equal(superConstructor.getLineNumber(), -1);
  assert.strictEqual(superConstructor.getObjectType(), owner);
  assert.strictEqual(superConstructor.getParameters(), parameters);
  assert.notStrictEqual(superConstructor.getParameterTypes(), parameterTypes);

  const method = binder.newMethodInvocationExpression(
    0x1_0000_0002,
    receiver,
    owner,
    "convert",
    "(I)Ljava/lang/String;",
    methodTypes,
    parameters,
  );
  assert.ok(method instanceof ClassFileMethodInvocationExpression);
  assert.equal(method.getLineNumber(), 2);
  assert.strictEqual(method.getTypeParameters(), typeParameters);
  assert.strictEqual(method.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(method.getExpression(), receiver);
  assert.equal(method.getInternalTypeName(), "pkg/Owner");
  assert.equal(method.getName(), "convert");
  assert.equal(method.getDescriptor(), "(I)Ljava/lang/String;");
  assert.strictEqual(method.getParameters(), parameters);
  assert.notStrictEqual(method.getParameterTypes(), parameterTypes);

  const field = binder.newFieldReferenceExpression(
    0x1_0000_0003,
    ObjectType.TYPE_STRING,
    receiver,
    owner,
    "value",
    "Ljava/lang/String;",
  );
  assert.equal(field.getLineNumber(), 3);
  assert.strictEqual(field.getType(), ObjectType.TYPE_STRING);
  assert.strictEqual(field.getExpression(), receiver);
  assert.equal(field.getInternalTypeName(), "pkg/Owner");
  assert.equal(field.getName(), "value");
  assert.equal(field.getDescriptor(), "Ljava/lang/String;");
});

test("abstract binder update mutates new expressions and legacy parameter binding is inert", () => {
  const binder = new JavaTypeParametersToTypeArgumentsBinder();
  const owner = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const parameters = NoExpression.NO_EXPRESSION;
  const parameterTypes = new Types(
    PrimitiveType.TYPE_INT,
    ObjectType.TYPE_STRING,
  );
  const methodTypes = new MethodTypes();
  methodTypes.parameterTypes = parameterTypes;
  const expression = new ClassFileNewExpression(7, owner);

  binder.updateNewExpression(expression, "(I)V", methodTypes, parameters);
  assert.equal(expression.getDescriptor(), "(I)V");
  assert.strictEqual(expression.getParameters(), parameters);
  assert.ok(expression.getParameterTypes() instanceof Types);
  assert.notStrictEqual(expression.getParameterTypes(), parameterTypes);

  assert.doesNotThrow(() =>
    binder.bindParameterTypesWithArgumentTypes(
      null as unknown as ObjectType,
      null as unknown as typeof NoExpression.NO_EXPRESSION,
    ),
  );
});

test("binder preserves Java null failure boundaries", () => {
  const binder = new JavaTypeParametersToTypeArgumentsBinder();
  const owner = new ObjectType("pkg/Owner", "pkg.Owner", "Owner");
  const parameters = NoExpression.NO_EXPRESSION;
  const methodTypes = new MethodTypes();

  assertJavaError(
    () =>
      binder.newConstructorInvocationExpression(
        1,
        owner,
        "()V",
        null as unknown as MethodTypes,
        parameters,
      ),
    "NullPointerException",
  );
  const nullOwnerConstructor = binder.newConstructorInvocationExpression(
    1,
    null as unknown as ObjectType,
    "()V",
    methodTypes,
    parameters,
  );
  assert.equal(nullOwnerConstructor.getObjectType(), null);

  const nullReturnedTypeMethod = binder.newMethodInvocationExpression(
    1,
    parameters,
    owner,
    "m",
    "()V",
    methodTypes,
    parameters,
  );
  assert.equal(nullReturnedTypeMethod.getType(), null);

  const nullCollaboratorField = binder.newFieldReferenceExpression(
    1,
    null as unknown as ObjectType,
    null as unknown as typeof NoExpression.NO_EXPRESSION,
    owner,
    "f",
    "Ljava/lang/Object;",
  );
  assert.equal(nullCollaboratorField.getType(), null);
  assert.equal(nullCollaboratorField.getExpression(), null);

  assertJavaError(
    () =>
      binder.newMethodInvocationExpression(
        1,
        parameters,
        null as unknown as ObjectType,
        "m",
        "()V",
        methodTypes,
        parameters,
      ),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      binder.newFieldReferenceExpression(
        1,
        ObjectType.TYPE_STRING,
        parameters,
        null as unknown as ObjectType,
        "f",
        "Ljava/lang/String;",
      ),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      binder.updateNewExpression(
        null as unknown as ClassFileNewExpression,
        "()V",
        methodTypes,
        parameters,
      ),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      binder.updateNewExpression(
        new ClassFileNewExpression(1, owner),
        "()V",
        null as unknown as MethodTypes,
        parameters,
      ),
    "NullPointerException",
  );
});
