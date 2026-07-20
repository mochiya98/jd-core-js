import assert from "node:assert/strict";
import test from "node:test";

import { Base } from "../../src/org/jd/core/v1/util/Base.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class Value extends Base<Value> {
  public readonly label: string;

  public constructor(label: string) {
    super();
    this.label = label;
  }
}

function assertJavaError(
  action: () => unknown,
  expectedName: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, expectedName);
    assert.equal(error.message, "");
    return true;
  });
}

test("Base exposes one object as a non-list single-element sequence", () => {
  const value = new Value("value");

  assert.equal(value.isList(), false);
  assert.equal(value.size(), 1);
  assert.strictEqual(value.getFirst(), value);
  assert.strictEqual(value.getLast(), value);
  assertJavaError(() => value.getList(), "UnsupportedOperationException");
});

test("DefaultList-derived wrappers satisfy the Base list protocol", () => {
  const first = new Value("first");
  const last = new Value("last");
  const values: Base<Value> = new DefaultList(first, last);

  assert.equal(values.isList(), true);
  assert.equal(values.size(), 2);
  assert.strictEqual(values.getFirst(), first);
  assert.strictEqual(values.getLast(), last);
  assert.strictEqual(values.getList(), values);
  assert.deepEqual(Array.from(values), [first, last]);
});

test("Base Java-style iterator is one-shot and not removable", () => {
  const value = new Value("value");
  const iterator = value.iterator();

  assert.notStrictEqual(iterator, value.iterator());
  assert.equal(iterator.hasNext(), true);
  assert.strictEqual(iterator.next(), value);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
});

test("Base ECMAScript iteration yields the same object once per iteration", () => {
  const value = new Value("value");

  assert.deepEqual(Array.from(value), [value]);
  assert.deepEqual(Array.from(value), [value]);
});
