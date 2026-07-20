import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class NullClassLoader implements Loader {
  public readonly events: string[] = [];

  public canLoad(internalName: string): boolean {
    this.events.push(`canLoad:${internalName}`);
    return internalName === "sample/Null";
  }

  public load(internalName: string): Uint8Array | null {
    this.events.push(`load:${internalName}`);
    return null;
  }
}

const CACHE_NAMES = [
  "signatureToType",
  "internalTypeNameFieldNameToType",
  "descriptorToObjectType",
  "internalTypeNameToObjectType",
  "internalTypeNameToTypeTypes",
  "internalTypeNameMethodNameParameterCountToDeclaredParameterTypes",
  "internalTypeNameMethodNameParameterCountToParameterTypes",
  "internalTypeNameMethodNameDescriptorToMethodTypes",
  "signatureToMethodTypes",
  "assignableRawTypes",
  "superParameterizedObjectTypes",
  "hierarchy",
] as const;

type CacheName = (typeof CACHE_NAMES)[number];
type TypeMakerCaches = Record<CacheName, Map<unknown, unknown>>;

function caches(maker: TypeMaker): TypeMakerCaches {
  return maker as unknown as TypeMakerCaches;
}

test("TypeMaker keeps every mutable cache instance-owned across retained reuse", () => {
  const firstLoader = new NullClassLoader();
  const secondLoader = new NullClassLoader();
  const first = new TypeMaker(firstLoader);
  const second = new TypeMaker(secondLoader);
  const firstCaches = caches(first);
  const secondCaches = caches(second);

  for (const cacheName of CACHE_NAMES) {
    assert.ok(firstCaches[cacheName] instanceof Map, cacheName);
    assert.ok(secondCaches[cacheName] instanceof Map, cacheName);
    assert.notEqual(firstCaches[cacheName], secondCaches[cacheName], cacheName);
  }

  const firstGeneric = first.makeFromSignature("TT;");
  assert.equal(first.makeFromSignature("TT;"), firstGeneric);
  assert.notEqual(second.makeFromSignature("TT;"), firstGeneric);

  const thread = first.makeFromInternalTypeName("java/lang/Thread");
  assert.equal(thread.getInternalName(), "java/lang/Thread");
  assert.equal(thread.getQualifiedName(), "java.lang.Thread");
  assert.equal(thread.getName(), "Thread");
  assert.equal(first.makeFromInternalTypeName("java/lang/Thread"), thread);

  const state = first.makeFromInternalTypeName("java/lang/Thread$State");
  assert.equal(state.getInternalName(), "java/lang/Thread$State");
  assert.equal(state.getQualifiedName(), "java.lang.Thread.State");
  assert.equal(state.getName(), "State");
  assert.notEqual(state.getOuterType(), thread);
  assert.equal(
    first.makeFromInternalTypeName("java/lang/Thread"),
    state.getOuterType(),
  );
  assert.equal(first.makeFromInternalTypeName("java/lang/Thread$State"), state);

  const unknown = first.makeFromInternalTypeName("org/unknown/Class");
  assert.equal(unknown.getQualifiedName(), "org.unknown.Class");
  assert.equal(unknown.getName(), "Class");

  const unknownInner = first.makeFromInternalTypeName(
    "org/unknown/Class$InnerClass",
  );
  assert.equal(unknownInner.getQualifiedName(), "org.unknown.Class.InnerClass");
  assert.equal(unknownInner.getName(), "InnerClass");
  assert.notEqual(unknownInner.getOuterType(), unknown);
  assert.equal(
    first.makeFromInternalTypeName("org/unknown/Class"),
    unknownInner.getOuterType(),
  );

  assert.equal(first.makeTypeTypes("sample/Null"), null);
  assert.equal(first.makeTypeTypes("sample/Null"), null);
  assert.deepEqual(firstLoader.events.slice(-2), [
    "canLoad:sample/Null",
    "load:sample/Null",
  ]);
  assert.equal(
    firstLoader.events.filter((event) => event === "canLoad:sample/Null").length,
    1,
  );
  assert.equal(second.makeTypeTypes("sample/Null"), null);
  assert.deepEqual(secondLoader.events, [
    "canLoad:sample/Null",
    "load:sample/Null",
  ]);

  first.setFieldType("sample/Owner", "value", PrimitiveType.TYPE_INT);
  second.setFieldType("sample/Owner", "value", PrimitiveType.TYPE_LONG);
  assert.equal(
    first.makeFieldType("sample/Owner", "value", "I"),
    PrimitiveType.TYPE_INT,
  );
  assert.equal(
    second.makeFieldType("sample/Owner", "value", "J"),
    PrimitiveType.TYPE_LONG,
  );

  const firstMethod = first.makeMethodTypes("()I");
  const secondMethod = second.makeMethodTypes("()I");
  assert.equal(first.makeMethodTypes("()I"), firstMethod);
  assert.equal(second.makeMethodTypes("()I"), secondMethod);
  assert.notEqual(firstMethod, secondMethod);
});
