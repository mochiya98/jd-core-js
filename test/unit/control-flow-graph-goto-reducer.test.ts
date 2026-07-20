import assert from "node:assert/strict";
import test from "node:test";

import {
  BasicBlock,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ControlFlowGraphGotoReducer } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ControlFlowGraphGotoReducer.ts";

function indexes(values: Iterable<BasicBlock>): number[] {
  return Array.from(values, (value) => value.getIndex()).sort((left, right) => left - right);
}

test("ControlFlowGraphGotoReducer rewires a forward goto and retains the deleted block", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const goto = graph.newBasicBlock(BasicBlock.TYPE_GOTO, 0, 3);
  const successor = graph.newBasicBlock(BasicBlock.TYPE_RETURN_VALUE, 3, 4);

  start.setNext(goto);
  goto.setNext(successor);
  successor.setNext(BasicBlock.END);
  goto.getPredecessors().add(start);
  successor.getPredecessors().add(goto);

  ControlFlowGraphGotoReducer.reduce(graph);

  assert.equal(graph.getBasicBlocks().size(), 3);
  assert.equal(start.getNext(), successor);
  assert.equal(goto.getType(), BasicBlock.TYPE_DELETED);
  assert.equal(goto.getNext(), successor);
  assert.deepEqual(indexes(goto.getPredecessors()), [start.getIndex()]);
  assert.deepEqual(indexes(successor.getPredecessors()), [start.getIndex()]);
});

test("ControlFlowGraphGotoReducer converts a self goto without rewiring external predecessors", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const self = graph.newBasicBlock(BasicBlock.TYPE_GOTO, 0, 3);

  start.setNext(self);
  self.setNext(self);
  self.getPredecessors().add(start);
  self.getPredecessors().add(self);

  ControlFlowGraphGotoReducer.reduce(graph);

  assert.equal(start.getNext(), self);
  assert.equal(self.getType(), BasicBlock.TYPE_INFINITE_GOTO);
  assert.equal(self.getNext(), self);
  assert.deepEqual(indexes(self.getPredecessors()), [start.getIndex()]);
});

test("ControlFlowGraphGotoReducer preserves list-order mutation through a goto chain", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const first = graph.newBasicBlock(BasicBlock.TYPE_GOTO, 0, 3);
  const second = graph.newBasicBlock(BasicBlock.TYPE_GOTO, 3, 6);
  const successor = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 6, 7);

  start.setNext(first);
  first.setNext(second);
  second.setNext(successor);
  successor.setNext(BasicBlock.END);
  first.getPredecessors().add(start);
  second.getPredecessors().add(first);
  successor.getPredecessors().add(second);

  ControlFlowGraphGotoReducer.reduce(graph);

  assert.equal(start.getNext(), successor);
  assert.equal(first.getType(), BasicBlock.TYPE_DELETED);
  assert.equal(second.getType(), BasicBlock.TYPE_DELETED);
  assert.deepEqual(indexes(second.getPredecessors()), [start.getIndex()]);
  assert.deepEqual(indexes(successor.getPredecessors()), [start.getIndex()]);
});

test("ControlFlowGraphGotoReducer replaces only identity-equal predecessor edges", () => {
  const graph = new ControlFlowGraph(null);
  const predecessor = graph.newBasicBlock(BasicBlock.TYPE_CONDITIONAL_BRANCH, 0, 3);
  const goto = graph.newBasicBlock(BasicBlock.TYPE_GOTO, 3, 6);
  const successor = graph.newBasicBlock(BasicBlock.TYPE_RETURN_VALUE, 6, 7);
  const equalIndexDifferentIdentity = new BasicBlock(
    graph,
    goto.getIndex(),
    BasicBlock.TYPE_STATEMENTS,
    30,
    60,
    true,
  );

  predecessor.setNext(equalIndexDifferentIdentity);
  predecessor.setBranch(goto);
  goto.setNext(successor);
  goto.getPredecessors().add(predecessor);
  successor.getPredecessors().add(goto);

  ControlFlowGraphGotoReducer.reduce(graph);

  assert.equal(predecessor.getNext(), equalIndexDifferentIdentity);
  assert.equal(predecessor.getBranch(), successor);
  assert.equal(goto.getType(), BasicBlock.TYPE_DELETED);
});

test("ControlFlowGraphGotoReducer preserves Java null-dereference failures", () => {
  assert.throws(
    () => ControlFlowGraphGotoReducer.reduce(null as unknown as ControlFlowGraph),
    { name: "NullPointerException" },
  );

  const graph = new ControlFlowGraph(null);
  graph.newBasicBlock(BasicBlock.TYPE_GOTO, 0, 3).setNext(null);
  assert.throws(
    () => ControlFlowGraphGotoReducer.reduce(graph),
    { name: "NullPointerException" },
  );
});
