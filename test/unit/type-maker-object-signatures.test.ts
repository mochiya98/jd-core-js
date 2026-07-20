import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RejectingLoader implements Loader {
  public canLoadCalls = 0;
  public loadCalls = 0;

  public canLoad(_internalName: string): boolean {
    this.canLoadCalls++;
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    this.loadCalls++;
    return null;
  }
}

test("TypeMaker parses and caches object signatures and descriptors", () => {
  const loader = new RejectingLoader();
  const firstMaker = new TypeMaker(loader);
  const secondMaker = new TypeMaker(new RejectingLoader());

  const knownTypes = [
    ["Ljava/lang/Class;", ObjectType.TYPE_CLASS],
    ["Ljava/lang/Exception;", ObjectType.TYPE_EXCEPTION],
    ["Ljava/lang/Object;", ObjectType.TYPE_OBJECT],
    ["Ljava/lang/Throwable;", ObjectType.TYPE_THROWABLE],
    ["Ljava/lang/String;", ObjectType.TYPE_STRING],
    ["Ljava/lang/System;", ObjectType.TYPE_SYSTEM],
  ] as const;

  for (const [descriptor, knownType] of knownTypes) {
    assert.equal(firstMaker.makeFromSignature(descriptor), knownType);
    assert.equal(firstMaker.makeFromDescriptor(descriptor), knownType);
    assert.equal(
      firstMaker.makeFromInternalTypeName(knownType.getInternalName()),
      knownType,
    );
    assert.equal(secondMaker.makeFromSignature(descriptor), knownType);
  }

  const first = firstMaker.makeFromSignature("Lorg/unknown/Example;");
  const repeated = firstMaker.makeFromSignature("Lorg/unknown/Example;");
  const internal = firstMaker.makeFromInternalTypeName("org/unknown/Example");
  const descriptor = firstMaker.makeFromDescriptor("Lorg/unknown/Example;");
  const otherMaker = secondMaker.makeFromSignature("Lorg/unknown/Example;");

  assert.ok(first instanceof ObjectType);
  assert.equal(first.getInternalName(), "org/unknown/Example");
  assert.equal(first.getQualifiedName(), "org.unknown.Example");
  assert.equal(first.getName(), "Example");
  assert.equal(first.getDescriptor(), "Lorg/unknown/Example;");
  assert.equal(first.getDimension(), 0);
  assert.equal(first, repeated);
  assert.equal(first, internal);
  assert.equal(first, descriptor);
  assert.notEqual(first, otherMaker);

  const array = firstMaker.makeFromSignature("[[Lorg/unknown/Example;");
  const repeatedArray = firstMaker.makeFromSignature(
    "[[Lorg/unknown/Example;",
  );
  const descriptorArray = firstMaker.makeFromDescriptor(
    "[[Lorg/unknown/Example;",
  );

  assert.ok(array instanceof ObjectType);
  assert.equal(array.getInternalName(), "org/unknown/Example");
  assert.equal(array.getQualifiedName(), "org.unknown.Example");
  assert.equal(array.getName(), "Example");
  assert.equal(array.getDescriptor(), "[[Lorg/unknown/Example;");
  assert.equal(array.getDimension(), 2);
  assert.equal(array, repeatedArray);
  assert.notEqual(array, descriptorArray);
  assert.equal(
    descriptorArray,
    firstMaker.makeFromDescriptor("[[Lorg/unknown/Example;"),
  );

  assert.equal(
    firstMaker.makeFromDescriptorOrInternalTypeName("org/unknown/Example"),
    first,
  );
  assert.equal(
    firstMaker.makeFromDescriptorOrInternalTypeName(
      "[[Lorg/unknown/Example;",
    ),
    descriptorArray,
  );

  assert.equal(loader.canLoadCalls, 1);
  assert.equal(loader.loadCalls, 0);
});

test("TypeMaker fallback creation preserves inner and local class names", () => {
  const loader = new RejectingLoader();
  const maker = new TypeMaker(loader);

  const member = maker.makeFromInternalTypeName(
    "org/unknown/Outer$InnerClass",
  );
  assert.ok(member instanceof InnerObjectType);
  assert.equal(member.getInternalName(), "org/unknown/Outer$InnerClass");
  assert.equal(member.getQualifiedName(), "org.unknown.Outer.InnerClass");
  assert.equal(member.getName(), "InnerClass");
  assert.equal(
    member.getOuterType(),
    maker.makeFromInternalTypeName("org/unknown/Outer"),
  );

  const anonymous = maker.makeFromInternalTypeName("org/unknown/Outer$1");
  assert.ok(anonymous instanceof InnerObjectType);
  assert.equal(anonymous.getQualifiedName(), null);
  assert.equal(anonymous.getName(), null);

  const local = maker.makeFromInternalTypeName(
    "org/unknown/Outer$1LocalClass",
  );
  assert.ok(local instanceof InnerObjectType);
  assert.equal(local.getQualifiedName(), null);
  assert.equal(local.getName(), "LocalClass");

  const suffix = maker.makeFromSignature("Lorg/unknown/Outer.Inner;");
  assert.ok(suffix instanceof InnerObjectType);
  assert.equal(suffix.getInternalName(), "org/unknown/Outer$Inner");
  assert.equal(suffix.getQualifiedName(), "org.unknown.Outer.Inner");
  assert.equal(suffix.getName(), "Inner");
  assert.equal(suffix.getOuterType().getInternalName(), "org/unknown/Outer");

  assert.equal(loader.canLoadCalls, 3);
  assert.equal(loader.loadCalls, 0);
});

test("TypeMaker parses and caches type-variable signatures with dimensions", () => {
  const loader = new RejectingLoader();
  const firstMaker = new TypeMaker(loader);
  const secondMaker = new TypeMaker(new RejectingLoader());

  const scalar = firstMaker.makeFromSignature("TT;");
  const repeatedScalar = firstMaker.makeFromSignature("TT;");
  const otherScalar = secondMaker.makeFromSignature("TT;");
  const array = firstMaker.makeFromSignature("[[TValue;");

  assert.ok(scalar instanceof GenericType);
  assert.equal(scalar.getName(), "T");
  assert.equal(scalar.getDescriptor(), "T");
  assert.equal(scalar.getDimension(), 0);
  assert.equal(scalar, repeatedScalar);
  assert.notEqual(scalar, otherScalar);

  assert.ok(array instanceof GenericType);
  assert.equal(array.getName(), "Value");
  assert.equal(array.getDescriptor(), "Value");
  assert.equal(array.getDimension(), 2);
  assert.equal(array, firstMaker.makeFromSignature("[[TValue;"));

  assert.equal(loader.canLoadCalls, 0);
  assert.equal(loader.loadCalls, 0);
});
