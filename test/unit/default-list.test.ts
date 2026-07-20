import assert from "node:assert/strict";
import test from "node:test";

import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

function assertJavaError(
  action: () => unknown,
  name: string,
  message?: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    if (message !== undefined) {
      assert.equal(error.message, message);
    }
    return true;
  });
}

test("DefaultList constructors copy values in Java order", () => {
  const source = ["a", null, "b"];
  const fromArray = new DefaultList<string | null>(source);
  const fromCollection = new DefaultList<string | null>(new Set(source));
  const fromElements = new DefaultList<string | null>("a", "b", null);
  const fromNullArray = new DefaultList<string | null>(null);
  const withCapacity = new DefaultList<string>(4);

  source[0] = "changed";

  assert.deepEqual(fromArray.toArray(), ["a", null, "b"]);
  assert.deepEqual(fromCollection.toArray(), ["a", null, "b"]);
  assert.deepEqual(fromElements.toArray(), ["a", "b", null]);
  assert.deepEqual(fromNullArray.toArray(), []);
  assert.deepEqual(withCapacity.toArray(), []);
  assertJavaError(
    () => new DefaultList<string>(-1),
    "IllegalArgumentException",
    "Illegal Capacity: -1",
  );
});

test("DefaultList preserves ordered indexed mutation and return values", () => {
  const list = new DefaultList<string>();

  assert.equal(list.add("b"), true);
  list.add(0, "a");
  assert.equal(list.addAll(["d", "e"]), true);
  assert.equal(list.addAll(2, ["c"]), true);
  assert.equal(list.set(4, "E"), "e");
  assert.equal(list.remove(1), "b");
  assert.equal(list.removeElement("d"), true);
  assert.equal(list.removeElement("missing"), false);

  assert.deepEqual(list.toArray(), ["a", "c", "E"]);
  assert.equal(list.size(), 3);
  assert.equal(list.get(1), "c");
  assert.equal(list.contains("E"), true);
  assert.equal(list.indexOf("E"), 2);
  assert.equal(list.lastIndexOf("a"), 0);

  list.clear();
  assert.equal(list.isEmpty(), true);
});

test("DefaultList first and last methods preserve Java exception timing", () => {
  const list = new DefaultList("first", "middle", "last");

  assert.equal(list.getFirst(), "first");
  assert.equal(list.getLast(), "last");
  assert.equal(list.removeFirst(), "first");
  assert.equal(list.removeLast(), "last");
  assert.deepEqual(list.toArray(), ["middle"]);
  assert.equal(list.getList(), list);
  assert.equal(list.isList(), true);

  const empty = new DefaultList<string>();
  assertJavaError(
    () => empty.getFirst(),
    "IndexOutOfBoundsException",
    "Index 0 out of bounds for length 0",
  );
  assertJavaError(
    () => empty.getLast(),
    "IndexOutOfBoundsException",
    "Index -1 out of bounds for length 0",
  );
  assertJavaError(
    () => empty.removeFirst(),
    "IndexOutOfBoundsException",
    "Index 0 out of bounds for length 0",
  );
  assertJavaError(
    () => empty.removeLast(),
    "IndexOutOfBoundsException",
    "Index -1 out of bounds for length 0",
  );
});

test("DefaultList emptyList is shared and intentionally only partly immutable", () => {
  const strings = DefaultList.emptyList<string>();
  const numbers = DefaultList.emptyList<number>();
  const iterator = strings.iterator();

  strings.clear();

  assert.equal(strings, numbers as unknown as DefaultList<string>);
  assert.equal(iterator, strings);
  assert.equal(strings.iterator(), iterator);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
  assertJavaError(() => strings.add(0, "blocked"), "UnsupportedOperationException");
  assertJavaError(() => strings.set(0, "blocked"), "UnsupportedOperationException");
  assertJavaError(() => strings.remove(0), "UnsupportedOperationException");
  assertJavaError(() => strings.removeFirst(), "UnsupportedOperationException");
  assertJavaError(() => strings.removeLast(), "UnsupportedOperationException");

  assert.equal(strings.add("visible-by-index"), true);
  assert.equal(strings.size(), 1);
  assert.equal(strings.get(0), "visible-by-index");
  assert.equal(strings.iterator().hasNext(), false);
  assert.deepEqual([...strings], []);
  assert.equal(strings.toString(), "[]");
  assert.deepEqual(strings.toArray(), ["visible-by-index"]);
  assert.equal(strings.removeElement("visible-by-index"), true);
  assert.equal(strings.size(), 0);
});

test("DefaultList iterators preserve identity, removal, and fail-fast timing", () => {
  const list = new DefaultList("a", "b", "c");
  const firstIterator = list.iterator();
  const secondIterator = list.iterator();

  assert.notEqual(firstIterator, secondIterator);
  assert.equal(firstIterator.next(), "a");
  firstIterator.remove();
  assert.deepEqual(list.toArray(), ["b", "c"]);
  assertJavaError(() => firstIterator.remove(), "IllegalStateException");

  list.add("d");
  assertJavaError(() => firstIterator.next(), "ConcurrentModificationException");
});

test("DefaultList listIterator mutates at the cursor in Java order", () => {
  const list = new DefaultList("a", "c");
  const iterator = list.listIterator(1);

  assert.equal(iterator.hasPrevious(), true);
  assert.equal(iterator.previous(), "a");
  iterator.set("A");
  iterator.add("b");
  assert.equal(iterator.next(), "A");
  iterator.remove();

  assert.deepEqual(list.toArray(), ["b", "c"]);
  assert.equal(iterator.nextIndex(), 1);
  assert.equal(iterator.previousIndex(), 0);
});

test("DefaultList addAll with an empty collection still invalidates iterators", () => {
  const list = new DefaultList("value");
  const iterator = list.iterator();

  assert.equal(list.addAll([]), false);
  assertJavaError(() => iterator.next(), "ConcurrentModificationException");
});

test("DefaultList lookup and object removal use Java-style equals on the searched value", () => {
  class StoredValue {
    public readonly id: number;

    public constructor(id: number) {
      this.id = id;
    }
  }

  class SearchValue {
    public readonly id: number;

    public constructor(id: number) {
      this.id = id;
    }

    public equals(other: unknown): boolean {
      return other instanceof StoredValue && other.id === this.id;
    }
  }

  const stored = new StoredValue(7);
  const equalSearchValue = new SearchValue(7);
  const list = new DefaultList<StoredValue | SearchValue>([stored]);

  assert.equal(list.contains(equalSearchValue), true);
  assert.equal(list.indexOf(equalSearchValue), 0);
  assert.equal(list.lastIndexOf(equalSearchValue), 0);
  assert.equal(list.removeElement(equalSearchValue), true);
  assert.equal(list.isEmpty(), true);
});
