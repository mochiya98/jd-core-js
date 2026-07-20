import assert from "node:assert/strict";
import test from "node:test";

import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ControlFlowGraphReducer } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ControlFlowGraphReducer.ts";

class ExposedControlFlowGraphReducer extends ControlFlowGraphReducer {
  public static reduceShape(basicBlock: BasicBlock): boolean {
    return super.reduceConditionalBranchShape(basicBlock);
  }
}

test("a rejoined ternary arm produces TYPE_TERNARY_OPERATOR", () => {
  const graph = new ControlFlowGraph(null);
  const condition = graph.newBasicBlock(BasicBlock.TYPE_CONDITION, 0, 3);
  const whenTrue = graph.newBasicBlock(
    BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR,
    3,
    6,
  );
  const whenFalse = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 6, 9);
  const join = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 9, 10);

  condition.setNext(whenTrue);
  condition.setBranch(whenFalse);
  whenTrue.setNext(join);
  whenFalse.setNext(join);
  join.setNext(BasicBlock.END);

  whenTrue.getPredecessors().add(condition);
  whenFalse.getPredecessors().add(condition);
  join.getPredecessors().add(whenTrue);
  join.getPredecessors().add(whenFalse);

  assert.equal(ExposedControlFlowGraphReducer.reduceShape(condition), true);
  assert.equal(condition.getType(), BasicBlock.TYPE_TERNARY_OPERATOR);
  assert.equal(condition.getSub1(), whenTrue);
  assert.equal(condition.getSub2(), whenFalse);
  assert.equal(condition.getNext(), join);
  assert.equal(whenTrue.getNext(), BasicBlock.END);
  assert.equal(whenFalse.getNext(), BasicBlock.END);
});
