import assert from "node:assert/strict";
import test from "node:test";

import {
  BasicBlock,
  BasicBlockSet,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { Loop } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/Loop.ts";

function block(index: number): BasicBlock {
  return new BasicBlock(
    null,
    index,
    BasicBlock.TYPE_STATEMENTS,
    index,
    index + 1,
    true,
  );
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("Loop retains caller-owned members and mutable start/end references", () => {
  const start = block(1);
  const member = block(3);
  const end = block(9);
  const members = new BasicBlockSet([start, member]);
  const loop = new Loop(start, members, end);

  assert.equal(loop.getStart(), start);
  assert.equal(loop.getMembers(), members);
  assert.equal(loop.getEnd(), end);

  const replacementStart = block(5);
  const replacementEnd = block(11);
  loop.setStart(replacementStart);
  loop.setEnd(replacementEnd);
  members.add(replacementStart);

  assert.equal(loop.getStart(), replacementStart);
  assert.equal(loop.getEnd(), replacementEnd);
  assert.equal(loop.getMembers()?.contains(replacementStart), true);

  loop.setEnd(null);
  assert.equal(loop.getEnd(), null);
});

test("Loop equality uses exact classes, block equality, and member-set contents", () => {
  class ExtendedLoop extends Loop {}

  const start = block(1);
  const equalStart = block(1);
  const first = block(3);
  const second = block(7);
  const equalFirst = block(3);
  const equalSecond = block(7);
  const end = block(9);
  const equalEnd = block(9);
  const left = new Loop(start, new BasicBlockSet([first, second]), end);
  const right = new Loop(
    equalStart,
    new BasicBlockSet([equalSecond, equalFirst]),
    equalEnd,
  );

  assert.equal(left.equals(left), true);
  assert.equal(left.equals(right), true);
  assert.equal(left.equals(null), false);
  assert.equal(left.equals({}), false);
  assert.equal(
    left.equals(
      new ExtendedLoop(start, new BasicBlockSet([first, second]), end),
    ),
    false,
  );
  assert.equal(
    left.equals(new Loop(start, new BasicBlockSet([first]), end)),
    false,
  );
  assertJavaError(
    () => left.equals(new Loop(start, new BasicBlockSet([first, second]), null)),
    "NullPointerException",
  );
  assert.equal(
    new Loop(start, new BasicBlockSet([first, second]), null).equals(
      new Loop(equalStart, new BasicBlockSet([equalSecond, equalFirst]), null),
    ),
    true,
  );
});

test("Loop hash code reproduces Java signed 32-bit arithmetic", () => {
  const start = block(1);
  const first = block(3);
  const second = block(7);
  const end = block(9);

  assert.equal(
    new Loop(start, new BasicBlockSet([start, first, second]), end).hashCode(),
    -692697505,
  );
  assert.equal(
    new Loop(start, new BasicBlockSet([start, first, second]), null).hashCode(),
    -1071585168,
  );
});

test("Loop text follows supplied member iteration order and Java null rendering", () => {
  const start = block(1);
  const first = block(3);
  const second = block(7);

  assert.equal(
    new Loop(
      start,
      new BasicBlockSet([second, start, first]),
      null,
    ).toString(),
    "Loop{start=1, members=[7, 1, 3], end=}",
  );
  assert.equal(
    new Loop(start, null, BasicBlock.END).toString(),
    "Loop{start=1, members=[], end=-1}",
  );
  assertJavaError(
    () => new Loop(start, null, BasicBlock.END).hashCode(),
    "NullPointerException",
  );
});
