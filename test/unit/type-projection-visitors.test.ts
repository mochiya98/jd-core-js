import assert from "node:assert/strict";
import test from "node:test";

import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";
import { BaseTypeToTypeArgumentVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/BaseTypeToTypeArgumentVisitor.ts";
import { CreateTypeFromTypeArgumentVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/CreateTypeFromTypeArgumentVisitor.ts";
import { GetTypeArgumentVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/GetTypeArgumentVisitor.ts";
import { TypeArgumentToTypeVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/TypeArgumentToTypeVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

const genericType = new GenericType("T");
const objectType = new ObjectType("example/Value", "example.Value", "Value");
const innerType = new InnerObjectType(
  "example/Outer$Inner",
  "example.Outer.Inner",
  "Inner",
  objectType,
);

test("BaseTypeToTypeArgumentVisitor projects concrete types and first-list state", () => {
  const visitor = new BaseTypeToTypeArgumentVisitor();

  assert.equal(visitor.getTypeArgument(), null);

  for (const type of [PrimitiveType.TYPE_INT, objectType, innerType, genericType]) {
    type.acceptTypeVisitor(visitor);
    assert.equal(visitor.getTypeArgument(), type);
    visitor.init();
    assert.equal(visitor.getTypeArgument(), null);
  }

  new Types().acceptTypeVisitor(visitor);
  assert.equal(
    visitor.getTypeArgument(),
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  );

  const types = new Types(genericType, objectType);
  types.acceptTypeVisitor(visitor);
  assert.equal(visitor.getTypeArgument(), genericType);
});

test("CreateTypeFromTypeArgumentVisitor preserves identity and nullable projections", () => {
  const visitor = new CreateTypeFromTypeArgumentVisitor();

  assert.equal(visitor.getType(), null);

  for (const type of [PrimitiveType.TYPE_LONG, objectType, innerType, genericType]) {
    type.acceptTypeArgumentVisitor(visitor);
    assert.equal(visitor.getType(), type);
    visitor.init();
    assert.equal(visitor.getType(), null);
  }

  DiamondTypeArgument.DIAMOND.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), null);
  WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), null);
  new TypeArguments([objectType]).acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), null);

  const extendsArgument = new WildcardExtendsTypeArgument(genericType);
  extendsArgument.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), genericType);

  const superArgument = new WildcardSuperTypeArgument(objectType);
  superArgument.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), objectType);

  new WildcardExtendsTypeArgument(null).acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), null);
});

test("GetTypeArgumentVisitor returns only object and inner type arguments", () => {
  const argumentsList = new TypeArguments([genericType]);
  const parameterizedObject = objectType.createType(argumentsList);
  const parameterizedInner = innerType.createType(argumentsList);
  const visitor = new GetTypeArgumentVisitor();

  assert.equal(visitor.getTypeArguments(), null);

  parameterizedObject.acceptTypeVisitor(visitor);
  assert.equal(visitor.getTypeArguments(), argumentsList);
  parameterizedInner.acceptTypeVisitor(visitor);
  assert.equal(visitor.getTypeArguments(), argumentsList);

  for (const type of [PrimitiveType.TYPE_BOOLEAN, genericType, new Types(objectType)]) {
    type.acceptTypeVisitor(visitor);
    assert.equal(visitor.getTypeArguments(), null);
  }

  visitor.init();
  assert.equal(visitor.getTypeArguments(), null);
});

test("TypeArgumentToTypeVisitor unwraps arguments and preserves Java failure timing", () => {
  const visitor = new TypeArgumentToTypeVisitor();

  assert.equal(visitor.getType(), null);

  DiamondTypeArgument.DIAMOND.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), ObjectType.TYPE_OBJECT);
  WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), ObjectType.TYPE_OBJECT);

  for (const type of [PrimitiveType.TYPE_DOUBLE, objectType, innerType, genericType]) {
    type.acceptTypeArgumentVisitor(visitor);
    assert.equal(visitor.getType(), type);
  }

  new WildcardExtendsTypeArgument(genericType).acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), genericType);
  new WildcardSuperTypeArgument(objectType).acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), objectType);

  new TypeArguments().acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getType(), ObjectType.TYPE_UNDEFINED_OBJECT);
  new TypeArguments([DiamondTypeArgument.DIAMOND, genericType]).acceptTypeArgumentVisitor(
    visitor,
  );
  assert.equal(visitor.getType(), ObjectType.TYPE_OBJECT);

  visitor.init();
  assert.equal(visitor.getType(), null);

  assertJavaError(
    () =>
      new WildcardExtendsTypeArgument(null).acceptTypeArgumentVisitor(visitor),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      new TypeArguments([null as unknown as GenericType]).acceptTypeArgumentVisitor(
        visitor,
      ),
    "NullPointerException",
  );
});
