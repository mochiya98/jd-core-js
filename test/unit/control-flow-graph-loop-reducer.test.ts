import assert from "node:assert/strict";
import test from "node:test";

import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ControlFlowGraphLoopReducer } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ControlFlowGraphLoopReducer.ts";

function indexes(
  dominators: { get(index: number): boolean },
  length: number,
): number[] {
  const result: number[] = [];
  for (let index = 0; index < length; index++) {
    if (dominators.get(index)) {
      result.push(index);
    }
  }
  return result;
}

test("buildDominatorIndexes converges across a back edge and includes deleted blocks", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const header = graph.newBasicBlock(BasicBlock.TYPE_CONDITIONAL_BRANCH, 0, 3);
  const body = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 3, 6);
  const branch = graph.newBasicBlock(BasicBlock.TYPE_CONDITIONAL_BRANCH, 6, 9);
  const deletedBackEdge = graph.newBasicBlock(BasicBlock.TYPE_DELETED, 9, 12);
  const exit = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 12, 13);

  header.getPredecessors().add(start);
  header.getPredecessors().add(deletedBackEdge);
  body.getPredecessors().add(header);
  branch.getPredecessors().add(body);
  deletedBackEdge.getPredecessors().add(branch);
  exit.getPredecessors().add(branch);

  const dominators = ControlFlowGraphLoopReducer.buildDominatorIndexes(graph);

  assert.equal(dominators.length, 6);
  assert.deepEqual(indexes(dominators[0]!, 6), [0]);
  assert.deepEqual(indexes(dominators[1]!, 6), [0, 1]);
  assert.deepEqual(indexes(dominators[2]!, 6), [0, 1, 2]);
  assert.deepEqual(indexes(dominators[3]!, 6), [0, 1, 2, 3]);
  assert.deepEqual(indexes(dominators[4]!, 6), [0, 1, 2, 3, 4]);
  assert.deepEqual(indexes(dominators[5]!, 6), [0, 1, 2, 3, 5]);
});

test("buildDominatorIndexes preserves Java initialization and array failures", () => {
  assert.throws(
    () =>
      ControlFlowGraphLoopReducer.buildDominatorIndexes(
        null as unknown as ControlFlowGraph,
      ),
    { name: "NullPointerException" },
  );

  assert.throws(
    () =>
      ControlFlowGraphLoopReducer.buildDominatorIndexes(
        new ControlFlowGraph(null),
      ),
    { name: "ArrayIndexOutOfBoundsException" },
  );

  const disconnected = new ControlFlowGraph(null);
  disconnected.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  disconnected.newBasicBlock(BasicBlock.TYPE_DELETED, 1, 2);
  const disconnectedDominators =
    ControlFlowGraphLoopReducer.buildDominatorIndexes(disconnected);
  assert.deepEqual(indexes(disconnectedDominators[0]!, 2), [0]);
  assert.deepEqual(indexes(disconnectedDominators[1]!, 2), [0, 1]);

  const invalidIndex = new ControlFlowGraph(null);
  invalidIndex.getBasicBlocks().add(
    new BasicBlock(
      invalidIndex,
      3,
      BasicBlock.TYPE_STATEMENTS,
      0,
      1,
      true,
    ),
  );
  assert.throws(
    () => ControlFlowGraphLoopReducer.buildDominatorIndexes(invalidIndex),
    { name: "ArrayIndexOutOfBoundsException" },
  );
});

test("identifyNaturalLoops finds a conditional-header back edge and its natural exit", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const header = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    0,
    3,
  );
  const body = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 3, 6);
  const exit = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 6, 7);

  start.setNext(header);
  header.setNext(body);
  header.setBranch(exit);
  body.setNext(header);

  header.getPredecessors().add(start);
  header.getPredecessors().add(body);
  body.getPredecessors().add(header);
  exit.getPredecessors().add(header);

  const dominators = ControlFlowGraphLoopReducer.buildDominatorIndexes(graph);
  const loops = ControlFlowGraphLoopReducer.identifyNaturalLoops(
    graph,
    dominators,
  );
  const loop = loops.get(0);

  assert.equal(loops.size(), 1);
  assert.equal(loop.getStart(), header);
  assert.deepEqual(
    Array.from(loop.getMembers()!, (member) => member.getIndex()).sort(
      (left, right) => left - right,
    ),
    [1, 2],
  );
  assert.equal(loop.getEnd(), exit);
});

test("identifyNaturalLoops keeps discovery order when loop sizes compare equal", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const firstHeader = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    0,
    2,
  );
  const firstBody = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 2, 4);
  const between = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 4, 5);
  const secondHeader = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    5,
    7,
  );
  const secondBody = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 7, 9);
  const exit = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 9, 10);

  start.setNext(firstHeader);
  firstHeader.setNext(firstBody);
  firstHeader.setBranch(between);
  firstBody.setNext(firstHeader);
  between.setNext(secondHeader);
  secondHeader.setNext(secondBody);
  secondHeader.setBranch(exit);
  secondBody.setNext(secondHeader);

  firstHeader.getPredecessors().add(start);
  firstHeader.getPredecessors().add(firstBody);
  firstBody.getPredecessors().add(firstHeader);
  between.getPredecessors().add(firstHeader);
  secondHeader.getPredecessors().add(between);
  secondHeader.getPredecessors().add(secondBody);
  secondBody.getPredecessors().add(secondHeader);
  exit.getPredecessors().add(secondHeader);

  const dominators = ControlFlowGraphLoopReducer.buildDominatorIndexes(graph);
  const loops = ControlFlowGraphLoopReducer.identifyNaturalLoops(
    graph,
    dominators,
  );

  assert.deepEqual(
    Array.from(loops, (loop) => loop.getStart().getIndex()),
    [1, 4],
  );
  assert.deepEqual(
    Array.from(loops, (loop) => loop.getMembers()!.size()),
    [2, 2],
  );
});

test("reduce wraps a natural loop and rewires its entry, back edge, and exit", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const header = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    0,
    3,
  );
  const body = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 3, 6);
  const exit = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 6, 7);

  start.setNext(header);
  header.setNext(body);
  header.setBranch(exit);
  body.setNext(header);
  exit.setNext(BasicBlock.END);

  header.getPredecessors().add(start);
  header.getPredecessors().add(body);
  body.getPredecessors().add(header);
  exit.getPredecessors().add(header);

  ControlFlowGraphLoopReducer.reduce(graph);

  const loop = graph.getBasicBlocks().get(4);
  assert.equal(loop.getType(), BasicBlock.TYPE_LOOP);
  assert.equal(start.getNext(), loop);
  assert.equal(loop.getSub1(), header);
  assert.equal(loop.getNext(), exit);
  assert.equal(loop.getFromOffset(), 0);
  assert.equal(loop.getToOffset(), 6);
  assert.deepEqual(Array.from(loop.getPredecessors()), [start]);
  assert.equal(header.getPredecessors().size(), 0);
  assert.equal(header.getNext(), body);
  assert.equal(header.getBranch(), BasicBlock.LOOP_END);
  assert.equal(body.getNext(), BasicBlock.LOOP_START);
  assert.deepEqual(Array.from(exit.getPredecessors()), [loop]);
});

test("reduce inserts a jump block for a shared non-end loop exit", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const header = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    0,
    3,
  );
  const body = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    3,
    6,
  );
  const sharedExit = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 10, 11);
  const naturalEnd = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 20, 21);

  start.setNext(header);
  header.setNext(body);
  header.setBranch(naturalEnd);
  body.setNext(header);
  body.setBranch(sharedExit);
  sharedExit.setNext(BasicBlock.END);
  naturalEnd.setNext(BasicBlock.END);

  header.getPredecessors().add(start);
  header.getPredecessors().add(body);
  body.getPredecessors().add(header);
  sharedExit.getPredecessors().add(body);
  sharedExit.getPredecessors().add(start);
  naturalEnd.getPredecessors().add(header);

  ControlFlowGraphLoopReducer.reduce(graph);

  const loop = graph.getBasicBlocks().get(5);
  const jump = graph.getBasicBlocks().get(6);
  assert.equal(loop.getType(), BasicBlock.TYPE_LOOP);
  assert.equal(jump.getType(), BasicBlock.TYPE_JUMP);
  assert.equal(body.getNext(), BasicBlock.LOOP_START);
  assert.equal(body.getBranch(), jump);
  assert.equal(jump.getFromOffset(), body.getFromOffset());
  assert.equal(jump.getToOffset(), sharedExit.getFromOffset());
  assert.deepEqual(Array.from(jump.getPredecessors()), [body]);
  assert.deepEqual(
    Array.from(sharedExit.getPredecessors()),
    [start],
  );
  assert.equal(header.getBranch(), BasicBlock.LOOP_END);
  assert.equal(loop.getNext(), naturalEnd);
});
