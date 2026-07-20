import assert from "node:assert/strict";
import test from "node:test";

import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { WatchDog } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/WatchDog.ts";

function block(index: number, type = BasicBlock.TYPE_STATEMENTS): BasicBlock {
  return new BasicBlock(null, index, type, index, index + 1, true);
}

function capture(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error) {
    assert.ok(error instanceof Error);
    return `${error.name}:${error.message}`;
  }
}

class TraceBlock extends BasicBlock {
  private readonly label: string;
  private readonly log: string[];

  public constructor(index: number, label: string, log: string[]) {
    super(null, index, BasicBlock.TYPE_STATEMENTS, index, index + 1, true);
    this.label = label;
    this.log = log;
  }

  public override toString(): string {
    this.log.push(this.label);
    return super.toString();
  }
}

class ExposedWatchDog extends WatchDog {
  public linkHash(parent: BasicBlock, child: BasicBlock): number {
    return new ExposedWatchDog.Link(parent, child).hashCode();
  }

  public linksEqual(
    leftParent: BasicBlock,
    leftChild: BasicBlock,
    rightParent: BasicBlock,
    rightChild: BasicBlock,
  ): boolean {
    const left = new ExposedWatchDog.Link(leftParent, leftChild);
    const right = new ExposedWatchDog.Link(rightParent, rightChild);
    return left.equals(right);
  }

  public linkEqualsOther(
    parent: BasicBlock,
    child: BasicBlock,
    other: unknown,
  ): boolean {
    return new ExposedWatchDog.Link(parent, child).equals(other);
  }

  public silentCheck(parent: BasicBlock, child: BasicBlock): boolean {
    if (!child.matchType(BasicBlock.GROUP_END)) {
      const link = new ExposedWatchDog.Link(parent, child);
      if (this.links.contains(link)) {
        return false;
      }
      this.links.add(link);
    }
    return true;
  }
}

test("WatchDog preserves index-pair duplicate detection, collisions, clear, and failure timing", () => {
  const watchdog = new WatchDog();
  watchdog.check(block(3), block(7));

  const trace: string[] = [];
  const repeatedParent = new TraceBlock(3, "parent", trace);
  const repeatedChild = new TraceBlock(7, "child", trace);
  const expectedMessage = `CFG watchdog: parent=${repeatedParent}, child=${repeatedChild}`;
  trace.length = 0;
  assert.equal(
    capture(() => watchdog.check(repeatedParent, repeatedChild)),
    `RuntimeException:${expectedMessage}`,
  );
  assert.deepEqual(trace, ["parent", "child"]);

  assert.doesNotThrow(() => watchdog.check(block(3), block(8)));
  assert.doesNotThrow(() => watchdog.check(block(4), block(7)));

  const colliding = new WatchDog();
  colliding.check(block(0), block(1));
  assert.doesNotThrow(() => colliding.check(block(31), block(0)));
  assert.match(
    capture(() => colliding.check(block(0), block(1))),
    /^RuntimeException:CFG watchdog:/u,
  );
  assert.match(
    capture(() => colliding.check(block(31), block(0))),
    /^RuntimeException:CFG watchdog:/u,
  );

  watchdog.clear();
  assert.doesNotThrow(() => watchdog.check(block(3), block(7)));
  assert.match(
    capture(() => watchdog.check(block(3), block(7))),
    /^RuntimeException:CFG watchdog:/u,
  );
});

test("WatchDog bypasses end-group children and preserves Link hash, equality, and cast failures", () => {
  const watchdog = new WatchDog();
  assert.doesNotThrow(() =>
    watchdog.check(null as unknown as BasicBlock, BasicBlock.END),
  );
  assert.doesNotThrow(() =>
    watchdog.check(null as unknown as BasicBlock, block(9, BasicBlock.TYPE_THROW)),
  );
  assert.throws(
    () => watchdog.check(block(1), null as unknown as BasicBlock),
    { name: "NullPointerException" },
  );
  assert.throws(
    () => watchdog.check(null as unknown as BasicBlock, block(1)),
    { name: "NullPointerException" },
  );

  const exposed = new ExposedWatchDog();
  const parent = block(0x7fff_ffff);
  const child = block(-0x8000_0000);
  assert.equal(
    exposed.linkHash(parent, child),
    (4_807_589 + parent.getIndex() + Math.imul(31, child.getIndex())) | 0,
  );
  assert.equal(exposed.linksEqual(block(5), block(8), block(5), block(8)), true);
  assert.equal(exposed.linksEqual(block(5), block(8), block(5), block(9)), false);
  assert.throws(
    () => exposed.linkEqualsOther(block(5), block(8), {}),
    { name: "ClassCastException" },
  );
  assert.throws(
    () => exposed.linkEqualsOther(block(5), block(8), null),
    { name: "NullPointerException" },
  );
});

test("a SilentWatchDog subclass detects the repeated directed edge in the final-cycle traversal pattern", () => {
  const watchdog = new ExposedWatchDog();
  const first = block(3);
  const second = block(7);
  first.setNext(second);
  second.setNext(first);

  function detectCycle(parent: BasicBlock): BasicBlock | null {
    const child = parent.getNext();
    assert.notEqual(child, null);
    if (
      !(child as BasicBlock).matchType(BasicBlock.GROUP_END) &&
      !watchdog.silentCheck(parent, child as BasicBlock)
    ) {
      return parent;
    }
    if ((child as BasicBlock).matchType(BasicBlock.GROUP_END)) {
      return null;
    }
    return detectCycle(child as BasicBlock);
  }

  assert.equal(detectCycle(first), first);

  const endWatchdog = new ExposedWatchDog();
  assert.equal(endWatchdog.silentCheck(first, BasicBlock.END), true);
  assert.equal(endWatchdog.silentCheck(first, BasicBlock.END), true);
});
