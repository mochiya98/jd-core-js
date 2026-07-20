import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeVisitor.ts";
import { UnmodifiableTypes } from "../../src/org/jd/core/v1/model/javasyntax/type/UnmodifiableTypes.ts";

function assertJavaError(
  action: () => unknown,
  name: string,
  expectedMessage?: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    if (expectedMessage !== undefined) {
      assert.equal(error.message, expectedMessage);
    }
    return true;
  });
}

class ExposedUnmodifiableTypes extends UnmodifiableTypes {
  public constructor(type: Type, ...types: Type[]) {
    super(type, ...types);
  }

  public removeRangePublic(fromIndex: number, toIndex: number): void {
    this.removeRange(fromIndex, toIndex);
  }
}

test("UnmodifiableTypes preserves constructors, reads, additions, and Types dispatch", () => {
  const first = ObjectType.TYPE_STRING;
  const second = ObjectType.TYPE_OBJECT;
  const third = ObjectType.TYPE_CLASS;
  const source = [first, second];
  const empty = new UnmodifiableTypes();
  const withCapacity = new UnmodifiableTypes(4);
  const fromCollection = new UnmodifiableTypes(source);
  const oneFromVarargs = new UnmodifiableTypes(first);
  const fromVarargs = new UnmodifiableTypes(first, second, third);
  source[0] = third;

  assert.equal(empty.size(), 0);
  assert.equal(withCapacity.size(), 0);
  assert.deepEqual(fromCollection.toArray(), [first, second]);
  assert.deepEqual(oneFromVarargs.toArray(), [first]);
  assert.deepEqual(fromVarargs.toArray(), [first, second, third]);
  assertJavaError(() => new UnmodifiableTypes(-1), "IllegalArgumentException");
  assertJavaError(
    () => new UnmodifiableTypes(null as unknown as Iterable<Type>),
    "NullPointerException",
  );

  assert.equal(fromCollection.isEmpty(), false);
  assert.equal(fromCollection.contains(first), true);
  assert.equal(fromCollection.indexOf(second), 1);
  assert.equal(fromCollection.lastIndexOf(second), 1);
  assert.equal(fromCollection.get(0), first);
  assert.equal(fromCollection.getFirst(), first);
  assert.equal(fromCollection.getLast(), second);
  assert.equal(fromCollection.isList(), true);
  assert.equal(fromCollection.getList(), fromCollection);
  assert.equal(fromCollection.isTypes(), true);
  assert.equal(fromCollection.isGenericType(), false);
  assert.equal(fromCollection.isInnerObjectType(), false);
  assert.equal(fromCollection.isObjectType(), false);
  assert.equal(fromCollection.isPrimitiveType(), false);
  assert.equal(fromCollection.getOuterType(), ObjectType.TYPE_UNDEFINED_OBJECT);
  assert.equal(fromCollection.getInternalName(), "");
  assert.deepEqual([...fromCollection], [first, second]);

  assert.equal(fromCollection.add(third), true);
  fromCollection.add(1, first);
  assert.equal(fromCollection.addAll([second, third]), true);
  assert.deepEqual(fromCollection.toArray(), [first, first, second, third, second, third]);

  let visitorCalls = 0;
  let visited: BaseType | null = null;
  const visitor: TypeVisitor = {
    visitPrimitiveType: () => undefined,
    visitObjectType: () => undefined,
    visitInnerObjectType: () => undefined,
    visitTypes: (types) => {
      visitorCalls++;
      visited = types;
    },
    visitGenericType: () => undefined,
  };
  fromCollection.acceptTypeVisitor(visitor);
  assert.equal(visitorCalls, 1);
  assert.equal(visited, fromCollection);
});

test("UnmodifiableTypes blocks each direct Java mutator before validating arguments", () => {
  const first = ObjectType.TYPE_STRING;
  const second = ObjectType.TYPE_OBJECT;
  const types = new UnmodifiableTypes(first, second);
  const exposed = new ExposedUnmodifiableTypes(first, second);
  const unsupported = "UnsupportedOperationException";

  assertJavaError(() => types.removeFirst(), unsupported);
  assertJavaError(() => types.removeLast(), unsupported);
  assertJavaError(() => types.remove(99), unsupported);
  assertJavaError(() => types.removeElement(first), unsupported);
  assertJavaError(() => types.clear(), unsupported);
  assertJavaError(
    () => types.removeAll(null as unknown as Iterable<unknown>),
    unsupported,
  );
  assertJavaError(
    () => types.retainAll(null as unknown as Iterable<unknown>),
    unsupported,
  );
  assertJavaError(() => types.set(99, first), unsupported);
  assertJavaError(
    () => types.removeIf(null as unknown as (type: Type) => boolean),
    unsupported,
  );
  assertJavaError(
    () => types.replaceAll(null as unknown as (type: Type) => Type),
    unsupported,
  );
  assertJavaError(() => exposed.removeRangePublic(-1, 99), unsupported);
  assert.deepEqual(types.toArray(), [first, second]);
  assert.deepEqual(exposed.toArray(), [first, second]);
});

test("UnmodifiableTypes list iterators preserve reads and block every write path", () => {
  const first = ObjectType.TYPE_STRING;
  const second = ObjectType.TYPE_OBJECT;
  const third = ObjectType.TYPE_CLASS;
  const types = new UnmodifiableTypes(first, second, third);
  const iterator = types.listIterator();
  const unsupported = "UnsupportedOperationException";

  assert.equal(iterator.previousIndex(), -1);
  assert.equal(iterator.nextIndex(), 0);
  assert.equal(iterator.hasPrevious(), false);
  assert.equal(iterator.hasNext(), true);
  assertJavaError(() => iterator.remove(), unsupported);
  assertJavaError(() => iterator.set(first), unsupported);
  assertJavaError(() => iterator.add(first), unsupported);

  assert.equal(iterator.next(), first);
  assert.equal(iterator.previousIndex(), 0);
  assert.equal(iterator.nextIndex(), 1);
  assert.equal(iterator.hasPrevious(), true);
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.previous(), first);
  assertJavaError(() => iterator.remove(), unsupported);
  assertJavaError(() => iterator.set(second), unsupported);
  assertJavaError(() => iterator.add(second), unsupported);
  assert.deepEqual(types.toArray(), [first, second, third]);

  assertJavaError(() => types.listIterator(99), "IndexOutOfBoundsException");

  const failFast = types.listIterator();
  assert.equal(failFast.next(), first);
  types.add(first);
  assertJavaError(() => failFast.next(), "ConcurrentModificationException");
});

test("UnmodifiableTypes ordinary iterator removal keeps Java state-check timing", () => {
  const first = ObjectType.TYPE_STRING;
  const second = ObjectType.TYPE_OBJECT;
  const types = new UnmodifiableTypes(first, second);
  const beforeNext = types.iterator();

  assertJavaError(() => beforeNext.remove(), "IllegalStateException");

  const afterNext = types.iterator();
  assert.equal(afterNext.next(), first);
  assertJavaError(() => afterNext.remove(), "UnsupportedOperationException");
  assert.deepEqual(types.toArray(), [first, second]);
});
