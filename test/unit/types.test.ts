import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import type { TypeVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

function createTrackingVisitor(
  calls: string[],
  values: BaseType[],
): TypeVisitor {
  return {
    visitPrimitiveType: () => calls.push("primitive"),
    visitObjectType: () => calls.push("object"),
    visitInnerObjectType: () => calls.push("inner"),
    visitTypes: (value) => {
      calls.push("types");
      values.push(value);
    },
    visitGenericType: () => calls.push("generic"),
  };
}

test("Types preserves every constructor and inherited list behavior", () => {
  const first = ObjectType.TYPE_STRING;
  const second = ObjectType.TYPE_OBJECT;
  const third = ObjectType.TYPE_CLASS;
  const source: Type[] = [first, second];
  const empty = new Types();
  const withCapacity = new Types(4);
  const fromCollection = new Types(source);
  const oneFromCollection = new Types([first]);
  const oneFromVarargs = new Types(first);
  const fromVarargs = new Types(first, second, third);

  source[0] = third;

  assert.equal(empty.size(), 0);
  assert.equal(withCapacity.size(), 0);
  assert.deepEqual(fromCollection.toArray(), [first, second]);
  assert.deepEqual(oneFromCollection.toArray(), [first]);
  assert.deepEqual(oneFromVarargs.toArray(), [first]);
  assert.deepEqual(fromVarargs.toArray(), [first, second, third]);
  assert.equal(fromCollection.isList(), true);
  assert.equal(fromCollection.getFirst(), first);
  assert.equal(fromCollection.getLast(), second);
  assert.equal(fromCollection.getList(), fromCollection);
  assert.equal(fromCollection.set(1, third), second);
  assert.equal(fromCollection.add(second), true);
  assert.equal(fromCollection.remove(0), first);
  assert.deepEqual(fromCollection.toArray(), [third, second]);

  assertJavaError(() => new Types(-1), "IllegalArgumentException");
  assertJavaError(
    () => new Types(null as unknown as Iterable<Type>),
    "NullPointerException",
  );
});

test("Types preserves BaseType defaults, identity, iteration, and visitor dispatch", () => {
  const first = ObjectType.TYPE_STRING;
  const second = ObjectType.TYPE_OBJECT;
  const values = new Types(first, second);
  const iterator = values.iterator();
  const calls: string[] = [];
  const visited: BaseType[] = [];

  assert.equal(values.isGenericType(), false);
  assert.equal(values.isInnerObjectType(), false);
  assert.equal(values.isObjectType(), false);
  assert.equal(values.isPrimitiveType(), false);
  assert.equal(values.isTypes(), true);
  assert.equal(values.getOuterType(), ObjectType.TYPE_UNDEFINED_OBJECT);
  assert.equal(values.getInternalName(), "");
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), first);
  assert.equal(iterator.next(), second);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assert.deepEqual([...values], [first, second]);

  values.acceptTypeVisitor(createTrackingVisitor(calls, visited));
  assert.deepEqual(calls, ["types"]);
  assert.deepEqual(visited, [values]);
});
