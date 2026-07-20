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

test("Loop equality dereferences a non-null end before testing the other end", () => {
  const start = block(1);
  const member = block(2);
  const left = new Loop(start, new BasicBlockSet([member]), block(3));
  const right = new Loop(start, new BasicBlockSet([member]), null);

  assert.throws(() => left.equals(right), (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, "NullPointerException");
    return true;
  });
});
