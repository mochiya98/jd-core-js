import assert from "node:assert/strict";
import test from "node:test";

import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";

class ExposedStack<E> extends DefaultStack<E> {
  public constructor(other?: ExposedStack<E>) {
    if (other === undefined) {
      super();
    } else {
      super(other);
    }
  }

  public capacity(): number {
    return this.elements.length;
  }

  public headValue(): number {
    return this.head;
  }

  public slot(index: number): E | null {
    return this.elements[index] ?? null;
  }

  public sharesElementsWith(other: ExposedStack<E>): boolean {
    return this.elements === other.elements;
  }
}

function assertJavaArrayBoundsError(
  action: () => unknown,
  expectedIndex: number,
  expectedLength = 16,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, "ArrayIndexOutOfBoundsException");
    assert.equal(
      error.message,
      `Index ${expectedIndex} out of bounds for length ${expectedLength}`,
    );
    return true;
  });
}

test("DefaultStack grows and preserves last-in-first-out identity", () => {
  const stack = new ExposedStack<object>();
  const values = Array.from({ length: 17 }, () => ({}));

  assert.equal(stack.capacity(), 16);
  assert.equal(stack.size(), 0);
  assert.equal(stack.isEmpty(), true);
  assert.equal(stack.slot(0), null);

  for (const value of values.slice(0, 16)) {
    stack.push(value);
  }
  assert.equal(stack.capacity(), 16);

  stack.push(values[16] as object);
  assert.equal(stack.capacity(), 32);
  assert.equal(stack.size(), 17);
  assert.strictEqual(stack.peek(), values[16]);
  assert.strictEqual(stack.pop(), values[16]);
  assert.equal(stack.slot(16), null);
  assert.strictEqual(stack.peek(), values[15]);
});

test("DefaultStack clear and copies preserve Java backing-array behavior", () => {
  const retained = {};
  const cleared = new ExposedStack<object>();
  cleared.push(retained);
  cleared.push({});
  cleared.clear();

  assert.equal(cleared.capacity(), 16);
  assert.equal(cleared.headValue(), 0);
  assert.equal(cleared.isEmpty(), true);
  assert.strictEqual(cleared.slot(0), retained);

  const source = new ExposedStack<object>();
  const sourceValues = Array.from({ length: 20 }, () => ({}));
  for (const value of sourceValues) {
    source.push(value);
  }

  const constructedCopy = new ExposedStack(source);
  assert.equal(constructedCopy.capacity(), 32);
  assert.equal(constructedCopy.size(), 20);
  assert.equal(constructedCopy.sharesElementsWith(source), false);
  assert.strictEqual(constructedCopy.slot(0), sourceValues[0]);
  assert.strictEqual(constructedCopy.peek(), sourceValues[19]);

  source.pop();
  assert.equal(constructedCopy.size(), 20);
  assert.strictEqual(constructedCopy.peek(), sourceValues[19]);

  const copied = new ExposedStack<object>();
  copied.copy(source);
  assert.equal(copied.capacity(), 19);
  assert.equal(copied.size(), 19);
  assert.strictEqual(copied.slot(0), sourceValues[0]);
  assert.strictEqual(copied.peek(), sourceValues[18]);

  const smallSource = new ExposedStack<object>();
  const small = {};
  smallSource.push(small);
  const retainedTarget = new ExposedStack<object>();
  retainedTarget.push({});
  const stale = {};
  retainedTarget.push(stale);
  retainedTarget.copy(smallSource);

  assert.equal(retainedTarget.capacity(), 16);
  assert.equal(retainedTarget.size(), 1);
  assert.strictEqual(retainedTarget.slot(0), small);
  assert.strictEqual(retainedTarget.slot(1), stale);
});

test("DefaultStack preserves peek and pop underflow timing", () => {
  const peekStack = new ExposedStack<object>();
  assertJavaArrayBoundsError(() => peekStack.peek(), -1);
  assert.equal(peekStack.headValue(), 0);

  const popStack = new ExposedStack<object>();
  assertJavaArrayBoundsError(() => popStack.pop(), -1);
  assert.equal(popStack.headValue(), -1);

  const target = new ExposedStack<object>();
  const retained = {};
  target.push(retained);
  assert.throws(() => target.copy(popStack), (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, "ArrayIndexOutOfBoundsException");
    assert.equal(error.message, "arraycopy: length -1 is negative");
    return true;
  });
  assert.equal(target.headValue(), 1);
  assert.equal(target.capacity(), 16);
  assert.strictEqual(target.slot(0), retained);
});

test("DefaultStack replace changes only the trailing identical run", () => {
  const stack = new ExposedStack<object>();
  const old = {};
  const barrier = {};
  const replacement = {};

  stack.push(old);
  stack.push(barrier);
  stack.push(old);
  stack.push(old);
  stack.replace(old, replacement);

  assert.strictEqual(stack.slot(0), old);
  assert.strictEqual(stack.slot(1), barrier);
  assert.strictEqual(stack.slot(2), replacement);
  assert.strictEqual(stack.slot(3), replacement);

  const sameShape = {};
  const identityOnly = new ExposedStack<object>();
  identityOnly.push(old);
  identityOnly.replace(sameShape, replacement);
  assert.strictEqual(identityOnly.peek(), old);
});

test("DefaultStack toString matches the Java structure", () => {
  const stack = new DefaultStack<string | null>();

  assert.equal(stack.toString(), "Stack{head=0, elements=[]}");
  stack.push("alpha");
  stack.push(null);
  stack.push("omega");
  assert.equal(
    stack.toString(),
    "Stack{head=3, elements=[alpha, null, omega]}",
  );
});
