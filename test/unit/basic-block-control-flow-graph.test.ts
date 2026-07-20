import assert from "node:assert/strict";
import test from "node:test";

import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import {
  BasicBlock,
  BasicBlockExceptionHandler,
  BasicBlockSet,
  BasicBlockSwitchCase,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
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

test("BasicBlock constants and singleton initialization preserve Java masks and links", () => {
  assert.equal(BasicBlock.TYPE_DELETED, 0);
  assert.equal(BasicBlock.TYPE_JUMP, 1 << 30);
  assert.equal(
    BasicBlock.GROUP_CONDITION,
    BasicBlock.TYPE_CONDITION |
      BasicBlock.TYPE_CONDITION_OR |
      BasicBlock.TYPE_CONDITION_AND |
      BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR,
  );

  assert.equal(BasicBlock.SWITCH_BREAK.getNext(), null);
  assert.equal(BasicBlock.LOOP_START.getNext(), null);
  assert.equal(BasicBlock.LOOP_CONTINUE.getNext(), null);
  assert.equal(BasicBlock.LOOP_END.getNext(), null);
  assert.equal(BasicBlock.END.getNext(), null);
  assert.equal(BasicBlock.RETURN.getNext(), BasicBlock.END);
  assert.equal(BasicBlock.END.getFirstLineNumber(), 0);
  assert.equal(BasicBlock.END.getLastLineNumber(), 0);
  assert.equal(BasicBlock.END.getBranch(), null);
  assert.equal(BasicBlock.END.getCondition(), null);
  assert.equal(BasicBlock.END.getSub1(), null);
  assert.equal(BasicBlock.END.getSub2(), null);
  assert.equal(BasicBlock.END.contains(null), true);
  assert.equal(BasicBlock.END.getPredecessors().add(BasicBlock.RETURN), false);
  assert.equal(BasicBlock.END.getPredecessors().size(), 0);
  assert.equal(BasicBlock.ExceptionHandler, BasicBlockExceptionHandler);
  assert.equal(BasicBlock.SwitchCase, BasicBlockSwitchCase);
});

test("ControlFlowGraph retains method and line-table identity and creates indexed blocks", () => {
  const method = new Method(0, "m", "()V", null, null);
  const graph = new ControlFlowGraph(method);
  const lines = [11, 12, 13];

  assert.equal(graph.getMethod(), method);
  assert.equal(graph.getLineNumber(123), 0);
  assertJavaError(
    () => graph.getStart(),
    "IndexOutOfBoundsException",
    "Index 0 out of bounds for length 0",
  );

  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const plain = graph.newBasicBlock(0x1_0000_0004, 0x1_0000_0001);
  const conditional = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITION,
    1,
    3,
    false,
  );
  const predecessors = new BasicBlockSet([start]);
  const supplied = graph.newBasicBlock(
    BasicBlock.TYPE_STATEMENTS,
    2,
    3,
    predecessors,
  );

  assert.equal(graph.getStart(), start);
  assert.deepEqual(
    graph.getBasicBlocks().toArray().map((block) => block.getIndex()),
    [0, 1, 2, 3],
  );
  assert.equal(plain.getType(), BasicBlock.TYPE_DELETED);
  assert.equal(plain.getFromOffset(), 4);
  assert.equal(plain.getToOffset(), 1);
  assert.equal(conditional.mustInverseCondition(), false);
  assert.equal(supplied.getPredecessors(), predecessors);

  graph.setOffsetToLineNumbers(lines);
  lines[1] = 99;
  assert.equal(graph.getLineNumber(1), 99);
  assert.equal(conditional.getFirstLineNumber(), 99);
  assert.equal(conditional.getLastLineNumber(), 13);
  assertJavaError(
    () => graph.getLineNumber(-1),
    "ArrayIndexOutOfBoundsException",
    "Index -1 out of bounds for length 3",
  );
  assertJavaError(
    () => graph.getBasicBlocks().remove(0),
    "RuntimeException",
    "Unexpected call",
  );
  graph.setOffsetToLineNumbers(null);
  assert.equal(graph.getLineNumber(-1), 0);
});

test("BasicBlock copy construction aliases graph edges and nested lists but not default predecessors", () => {
  const graph = new ControlFlowGraph(null);
  const original = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    3,
    9,
    false,
  );
  const next = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 9, 10);
  const branch = graph.newBasicBlock(BasicBlock.TYPE_RETURN_VALUE, 10, 11);
  const condition = graph.newBasicBlock(BasicBlock.TYPE_CONDITION, 3, 9);
  const sub1 = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 3, 6);
  const sub2 = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 6, 9);
  const cases = new DefaultList(new BasicBlockSwitchCase(7, branch));

  original.setNext(next);
  original.setBranch(branch);
  original.setCondition(condition);
  original.setSub1(sub1);
  original.setSub2(sub2);
  original.setSwitchCases(cases);
  original.addExceptionHandler("java/lang/Exception", branch);
  original.getPredecessors().add(next);

  const copy = graph.newBasicBlock(original);
  assert.equal(copy.getControlFlowGraph(), graph);
  assert.equal(copy.getType(), original.getType());
  assert.equal(copy.getNext(), next);
  assert.equal(copy.getBranch(), branch);
  assert.equal(copy.getCondition(), condition);
  assert.equal(copy.getSub1(), sub1);
  assert.equal(copy.getSub2(), sub2);
  assert.equal(copy.getSwitchCases(), cases);
  assert.equal(copy.getExceptionHandlers(), original.getExceptionHandlers());
  assert.notEqual(copy.getPredecessors(), original.getPredecessors());
  assert.equal(copy.getPredecessors().size(), 0);
});

test("nested handlers, switch cases, containment, and replacement preserve identity mutation", () => {
  const graph = new ControlFlowGraph(null);
  const owner = graph.newBasicBlock(BasicBlock.TYPE_TRY_DECLARATION, 0, 4);
  const old = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 4, 8);
  const equalIndexDifferentIdentity = new BasicBlock(
    graph,
    old.getIndex(),
    BasicBlock.TYPE_STATEMENTS,
    40,
    80,
    true,
  );
  const replacement = graph.newBasicBlock(BasicBlock.TYPE_RETURN_VALUE, 8, 9);

  owner.setNext(old);
  owner.setBranch(old);
  owner.setCondition(old);
  owner.setSub1(old);
  owner.setSub2(old);
  owner.setSwitchCases(
    new DefaultList(
      new BasicBlockSwitchCase(old),
      new BasicBlockSwitchCase(5, old),
    ),
  );
  owner.addExceptionHandler("A", old);
  owner.addExceptionHandler("B", old);
  owner.getPredecessors().add(old);
  owner.getPredecessors().add(equalIndexDifferentIdentity);
  const predecessorIterator = owner.getPredecessors().iterator();
  assert.equal(predecessorIterator.next(), old);
  predecessorIterator.remove();
  assert.equal(owner.getPredecessors().contains(old), false);
  owner.getPredecessors().add(old);

  assert.equal(owner.contains(old), true);
  assert.equal(owner.contains(equalIndexDifferentIdentity), false);
  assert.equal(owner.getExceptionHandlers().size(), 1);
  const handler = owner.getExceptionHandlers().get(0);
  assert.equal(handler.getInternalThrowableName(), "A");
  assert.deepEqual(handler.getOtherInternalThrowableNames()?.toArray(), ["B"]);

  owner.replace(old, replacement);
  assert.equal(owner.getNext(), replacement);
  assert.equal(owner.getBranch(), replacement);
  assert.equal(owner.getCondition(), old);
  assert.equal(owner.getSub1(), replacement);
  assert.equal(owner.getSub2(), replacement);
  assert.equal(handler.getBasicBlock(), replacement);
  assert.equal(owner.getSwitchCases().get(0).getBasicBlock(), replacement);
  assert.equal(owner.getPredecessors().contains(old), false);
  assert.equal(
    owner.getPredecessors().contains(equalIndexDifferentIdentity),
    true,
  );
  assert.equal(owner.getPredecessors().contains(replacement), true);

  const olds = new BasicBlockSet([replacement]);
  owner.replace(olds, BasicBlock.END);
  assert.equal(owner.getNext(), BasicBlock.END);
  assert.equal(owner.getBranch(), BasicBlock.END);
  assert.equal(owner.getSub1(), BasicBlock.END);
  assert.equal(owner.getSub2(), BasicBlock.END);
  assert.equal(handler.getBasicBlock(), BasicBlock.END);
  assert.equal(owner.getPredecessors().contains(BasicBlock.END), true);
});

test("condition inversion, type text, equality, hash, and nested model text match Java", () => {
  const graph = new ControlFlowGraph(null);
  const left = graph.newBasicBlock(BasicBlock.TYPE_CONDITION, 1, 2, false);
  const right = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR,
    2,
    3,
    true,
  );
  const compound = graph.newBasicBlock(BasicBlock.TYPE_CONDITION_AND, 1, 3);
  compound.setSub1(left);
  compound.setSub2(right);
  compound.inverseCondition();

  assert.equal(compound.getType(), BasicBlock.TYPE_CONDITION_OR);
  assert.equal(left.mustInverseCondition(), true);
  assert.equal(right.mustInverseCondition(), false);
  assert.equal(compound.matchType(BasicBlock.GROUP_CONDITION), true);
  assert.equal(compound.getTypeName(), "CONDITION_OR");

  const equalIndex = new BasicBlock(
    graph,
    compound.getIndex(),
    BasicBlock.TYPE_THROW,
    30,
    40,
    true,
  );
  assert.equal(compound.equals(equalIndex), true);
  assert.equal(compound.hashCode(), (378887654 + compound.getIndex()) | 0);

  compound.getPredecessors().add(right);
  compound.getPredecessors().add(left);
  assert.equal(
    compound.toString(),
    `BasicBlock{index=${compound.getIndex()}, from=1, to=3, type=CONDITION_OR, inverseCondition=true, predecessors=[${right.getIndex()}, ${left.getIndex()}]}`,
  );

  const handler = new BasicBlockExceptionHandler(null, left);
  handler.addInternalThrowableName("java/lang/Exception");
  assert.equal(
    handler.toString(),
    `BasicBlock.Handler{null, [java/lang/Exception] -> ${left.toString()}}`,
  );
  const defaultCase = new BasicBlockSwitchCase(left);
  const valueCase = new BasicBlockSwitchCase(-1, right);
  assert.equal(defaultCase.isDefaultCase(), true);
  assert.equal(defaultCase.getOffset(), 1);
  assert.equal(defaultCase.toString(), `BasicBlock.SwitchCase{default: ${left}}`);
  assert.equal(valueCase.isDefaultCase(), false);
  assert.equal(valueCase.getValue(), -1);
  assert.equal(valueCase.toString(), `BasicBlock.SwitchCase{'-1': ${right}}`);
});
