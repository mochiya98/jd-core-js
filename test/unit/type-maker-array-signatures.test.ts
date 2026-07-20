import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RejectingLoader implements Loader {
  public calls = 0;

  public canLoad(_internalName: string): boolean {
    this.calls++;
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    this.calls++;
    return null;
  }
}

test("TypeMaker counts only leading array dimensions", () => {
  assert.equal(TypeMaker.countDimension(""), 0);
  assert.equal(TypeMaker.countDimension("I"), 0);
  assert.equal(TypeMaker.countDimension("[I"), 1);
  assert.equal(TypeMaker.countDimension("[[I"), 2);
  assert.equal(TypeMaker.countDimension("[[[Ljava/lang/String;"), 3);
  assert.equal(TypeMaker.countDimension("I[["), 0);
  assert.equal(TypeMaker.countDimension("[["), 2);
  assert.throws(
    () => TypeMaker.countDimension(null as unknown as string),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
});

test("TypeMaker creates and caches primitive array types from signatures", () => {
  const loader = new RejectingLoader();
  const firstMaker = new TypeMaker(loader);
  const secondMaker = new TypeMaker(loader);
  const cases = [
    ["[B", "byte", 1],
    ["[[C", "char", 2],
    ["[[[D", "double", 3],
    ["[F", "float", 1],
    ["[[I", "int", 2],
    ["[[[J", "long", 3],
    ["[S", "short", 1],
    ["[[Z", "boolean", 2],
  ] as const;

  for (const [signature, name, dimension] of cases) {
    const first = firstMaker.makeFromSignature(signature);
    const repeated = firstMaker.makeFromSignature(signature);
    const second = secondMaker.makeFromSignature(signature);

    assert.ok(first instanceof ObjectType);
    assert.ok(second instanceof ObjectType);
    assert.equal(first.getName(), name);
    assert.equal(first.getDescriptor(), signature);
    assert.equal(first.getDimension(), dimension);
    assert.equal(first, repeated);
    assert.notEqual(first, second);
  }

  assert.equal(loader.calls, 0);
});
