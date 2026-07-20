import assert from "node:assert/strict";
import test from "node:test";

import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import {
  BasicBlock,
  BasicBlockSwitchCase,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ControlFlowGraphReducer } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ControlFlowGraphReducer.ts";

test("reduce converts a converged conditional branch into an empty if", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const conditional = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    0,
    3,
  );
  const join = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 3, 4);

  start.setNext(conditional);
  conditional.setNext(join);
  conditional.setBranch(join);
  join.setNext(BasicBlock.END);

  conditional.getPredecessors().add(start);
  join.getPredecessors().add(conditional);

  assert.equal(ControlFlowGraphReducer.reduce(graph), true);

  const condition = graph.getBasicBlocks().get(3);
  assert.equal(conditional.getType(), BasicBlock.TYPE_IF);
  assert.equal(conditional.getCondition(), condition);
  assert.equal(conditional.getSub1(), BasicBlock.END);
  assert.equal(conditional.getSub2(), null);
  assert.equal(conditional.getNext(), join);
  assert.equal(condition.getType(), BasicBlock.TYPE_CONDITION);
  assert.equal(condition.getFromOffset(), 0);
  assert.equal(condition.getToOffset(), 3);
  assert.equal(condition.getNext(), BasicBlock.END);
  assert.equal(condition.getBranch(), BasicBlock.END);
});

class MutableBitSet {
  private bits: boolean[] = [];

  public get(index: number): boolean {
    return this.bits[index | 0] ?? false;
  }

  public set(index: number): void {
    this.bits[index | 0] = true;
  }
}

test("reduce aggregates a conditional chain before constructing the if", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const first = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    0,
    3,
  );
  const second = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    3,
    6,
  );
  const body = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 6, 9);
  const join = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 9, 10);

  start.setNext(first);
  first.setNext(second);
  first.setBranch(join);
  second.setNext(join);
  second.setBranch(body);
  body.setNext(join);
  join.setNext(BasicBlock.END);

  first.getPredecessors().add(start);
  second.getPredecessors().add(first);
  body.getPredecessors().add(second);
  join.getPredecessors().add(first);
  join.getPredecessors().add(second);
  join.getPredecessors().add(body);

  assert.equal(ControlFlowGraphReducer.reduce(graph), true);

  const condition = first.getCondition();
  assert.notEqual(condition, null);
  assert.equal(first.getType(), BasicBlock.TYPE_IF);
  assert.equal(condition!.getType(), BasicBlock.TYPE_CONDITION_AND);
  assert.equal(condition!.getSub1()!.getType(), BasicBlock.TYPE_CONDITION);
  assert.equal(condition!.getSub2(), second);
  assert.equal(second.getNext(), join);
  assert.equal(second.getBranch(), body);
  assert.equal(body.getNext(), BasicBlock.END);
});

test("caller-owned visited state suppresses an already visited start block", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const conditional = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    0,
    3,
  );
  start.setNext(conditional);
  conditional.setNext(BasicBlock.END);
  conditional.setBranch(BasicBlock.END);

  const visited = new MutableBitSet();
  visited.set(start.getIndex());

  assert.equal(
    ControlFlowGraphReducer.reduce(visited, start, new MutableBitSet()),
    true,
  );
  assert.equal(conditional.getType(), BasicBlock.TYPE_CONDITIONAL_BRANCH);
});

test("reduce clones a shared terminal before constructing the if", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const conditional = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    0,
    3,
  );
  const sharedReturn = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 3, 4);
  const externalPredecessor = graph.newBasicBlock(
    BasicBlock.TYPE_STATEMENTS,
    4,
    5,
  );

  start.setNext(conditional);
  conditional.setNext(sharedReturn);
  conditional.setBranch(BasicBlock.END);
  sharedReturn.setNext(BasicBlock.END);

  conditional.getPredecessors().add(start);
  sharedReturn.getPredecessors().add(conditional);
  sharedReturn.getPredecessors().add(externalPredecessor);

  assert.equal(ControlFlowGraphReducer.reduce(graph), true);

  const clonedReturn = graph.getBasicBlocks().get(4);
  assert.equal(conditional.getType(), BasicBlock.TYPE_IF);
  assert.equal(conditional.getSub1(), clonedReturn);
  assert.equal(conditional.getNext(), BasicBlock.END);
  assert.equal(clonedReturn.getType(), BasicBlock.TYPE_RETURN);
  assert.equal(clonedReturn.getFromOffset(), sharedReturn.getFromOffset());
  assert.equal(clonedReturn.getToOffset(), sharedReturn.getToOffset());
  assert.deepEqual(Array.from(clonedReturn.getPredecessors()), [conditional]);
  assert.deepEqual(Array.from(sharedReturn.getPredecessors()), [externalPredecessor]);
});

class ExposedControlFlowGraphReducer extends ControlFlowGraphReducer {
  public static aggregate(basicBlock: BasicBlock): boolean {
    return super.aggregateConditionalBranches(basicBlock);
  }

  public static checkEclipseFinally(
    basicBlock: BasicBlock,
    finallyBlock: BasicBlock,
    maxOffset: number,
  ): boolean {
    return super.checkEclipseFinallyPattern(
      basicBlock,
      finallyBlock,
      maxOffset,
    );
  }

  public static findLoopUpdate(
    visited: MutableBitSet,
    basicBlock: BasicBlock,
  ): BasicBlock | null {
    return super.searchUpdateBlockAndCreateContinueLoop(visited, basicBlock);
  }
}


test("loop update discovery replaces incoming edges with LOOP_CONTINUE", () => {
  const graph = new ControlFlowGraph(null);
  graph.setOffsetToLineNumbers([20, 0, 0, 0, 0, 10]);
  const body = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, 5);
  const update = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 5, 6);

  body.setNext(update);
  update.setNext(BasicBlock.LOOP_START);
  update.getPredecessors().add(body);

  assert.equal(
    ExposedControlFlowGraphReducer.findLoopUpdate(new MutableBitSet(), body),
    update,
  );
  assert.equal(body.getNext(), BasicBlock.LOOP_CONTINUE);
  assert.deepEqual(Array.from(update.getPredecessors()), []);
});

test("aggregateConditionalBranches builds a ternary condition from matching child outcomes", () => {
  const graph = new ControlFlowGraph(null);
  const root = graph.newBasicBlock(BasicBlock.TYPE_CONDITIONAL_BRANCH, 0, 3);
  const whenTrue = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    3,
    6,
  );
  const whenFalse = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    6,
    9,
  );
  const success = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 9, 10);
  const failure = graph.newBasicBlock(BasicBlock.TYPE_THROW, 10, 11);

  root.setNext(whenTrue);
  root.setBranch(whenFalse);
  whenTrue.setNext(success);
  whenTrue.setBranch(failure);
  whenFalse.setNext(success);
  whenFalse.setBranch(failure);
  success.setNext(BasicBlock.END);
  failure.setNext(BasicBlock.END);

  whenTrue.getPredecessors().add(root);
  whenFalse.getPredecessors().add(root);
  success.getPredecessors().add(whenTrue);
  success.getPredecessors().add(whenFalse);
  failure.getPredecessors().add(whenTrue);
  failure.getPredecessors().add(whenFalse);

  assert.equal(ExposedControlFlowGraphReducer.aggregate(root), true);

  const condition = root.getCondition();
  assert.notEqual(condition, null);
  assert.equal(root.getType(), BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR);
  assert.equal(root.getSub1(), whenTrue);
  assert.equal(root.getSub2(), whenFalse);
  assert.equal(root.getNext(), success);
  assert.equal(root.getBranch(), failure);
  assert.equal(condition!.getType(), BasicBlock.TYPE_CONDITION);
  assert.equal(whenTrue.getType(), BasicBlock.TYPE_CONDITION);
  assert.equal(whenFalse.getType(), BasicBlock.TYPE_CONDITION);
  assert.deepEqual(Array.from(whenTrue.getPredecessors()), []);
  assert.deepEqual(Array.from(whenFalse.getPredecessors()), []);
});

test("aggregateConditionalBranches inverts the swapped ternary arm", () => {
  const graph = new ControlFlowGraph(null);
  const root = graph.newBasicBlock(BasicBlock.TYPE_CONDITIONAL_BRANCH, 0, 3);
  const whenTrue = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    3,
    6,
  );
  const whenFalse = graph.newBasicBlock(
    BasicBlock.TYPE_CONDITIONAL_BRANCH,
    6,
    9,
  );
  const success = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 9, 10);
  const failure = graph.newBasicBlock(BasicBlock.TYPE_THROW, 10, 11);

  root.setNext(whenTrue);
  root.setBranch(whenFalse);
  whenTrue.setNext(success);
  whenTrue.setBranch(failure);
  whenFalse.setNext(failure);
  whenFalse.setBranch(success);
  success.setNext(BasicBlock.END);
  failure.setNext(BasicBlock.END);

  whenTrue.getPredecessors().add(root);
  whenFalse.getPredecessors().add(root);
  success.getPredecessors().add(whenTrue);
  success.getPredecessors().add(whenFalse);
  failure.getPredecessors().add(whenTrue);
  failure.getPredecessors().add(whenFalse);

  assert.equal(whenFalse.mustInverseCondition(), true);
  assert.equal(ExposedControlFlowGraphReducer.aggregate(root), true);

  assert.equal(root.getType(), BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR);
  assert.equal(root.getNext(), success);
  assert.equal(root.getBranch(), failure);
  assert.equal(whenFalse.mustInverseCondition(), false);
});


test("reduce converts a switch declaration and removes a default shared end", () => {
  const graph = new ControlFlowGraph(null);
  const switchDeclaration = graph.newBasicBlock(
    BasicBlock.TYPE_SWITCH_DECLARATION,
    0,
    5,
  );
  const firstCase = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 10, 15);
  const secondCase = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 20, 25);
  const sharedEnd = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 30, 35);
  const externalPredecessor = graph.newBasicBlock(
    BasicBlock.TYPE_STATEMENTS,
    40,
    45,
  );

  firstCase.setNext(sharedEnd);
  secondCase.setNext(sharedEnd);
  sharedEnd.setNext(BasicBlock.RETURN);
  externalPredecessor.setNext(firstCase);

  firstCase.getPredecessors().add(switchDeclaration);
  firstCase.getPredecessors().add(externalPredecessor);
  secondCase.getPredecessors().add(switchDeclaration);
  sharedEnd.getPredecessors().add(firstCase);
  sharedEnd.getPredecessors().add(secondCase);

  switchDeclaration.setSwitchCases(
    new DefaultList(
      new BasicBlockSwitchCase(1, firstCase),
      new BasicBlockSwitchCase(2, secondCase),
      new BasicBlockSwitchCase(sharedEnd),
    ),
  );

  assert.equal(ControlFlowGraphReducer.reduce(graph), true);

  assert.equal(switchDeclaration.getType(), BasicBlock.TYPE_SWITCH);
  assert.equal(switchDeclaration.getNext(), sharedEnd);
  assert.deepEqual(
    Array.from(switchDeclaration.getSwitchCases(), (switchCase) => [
      switchCase.isDefaultCase(),
      switchCase.getValue(),
      switchCase.getBasicBlock(),
    ]),
    [
      [false, 1, firstCase],
      [false, 2, secondCase],
    ],
  );
  assert.equal(firstCase.getNext(), BasicBlock.SWITCH_BREAK);
  assert.equal(secondCase.getNext(), BasicBlock.SWITCH_BREAK);
  assert.equal(externalPredecessor.getNext(), BasicBlock.END);
  assert.deepEqual(Array.from(firstCase.getPredecessors()), [switchDeclaration]);
  assert.deepEqual(Array.from(sharedEnd.getPredecessors()), [switchDeclaration]);
});

test("reduce substitutes a loop-start switch exit with a switch break", () => {
  const graph = new ControlFlowGraph(null);
  const switchDeclaration = graph.newBasicBlock(
    BasicBlock.TYPE_SWITCH_DECLARATION,
    0,
    5,
  );
  const defaultBody = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 10, 15);
  const lastCase = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 20, 25);

  defaultBody.setNext(BasicBlock.LOOP_START);
  lastCase.setNext(BasicBlock.LOOP_START);
  defaultBody.getPredecessors().add(switchDeclaration);
  lastCase.getPredecessors().add(switchDeclaration);
  switchDeclaration.setSwitchCases(
    new DefaultList(
      new BasicBlockSwitchCase(defaultBody),
      new BasicBlockSwitchCase(1, lastCase),
    ),
  );

  assert.equal(ControlFlowGraphReducer.reduce(graph), true);

  assert.equal(switchDeclaration.getType(), BasicBlock.TYPE_SWITCH);
  assert.equal(switchDeclaration.getNext(), BasicBlock.LOOP_START);
  assert.equal(switchDeclaration.getSwitchCases().size(), 1);
  assert.equal(
    switchDeclaration.getSwitchCases().get(0).getBasicBlock(),
    lastCase,
  );
  assert.equal(defaultBody.getNext(), BasicBlock.SWITCH_BREAK);
  assert.equal(lastCase.getNext(), BasicBlock.SWITCH_BREAK);
});

test("reduce converts an ordinary try declaration and splits the shared end", () => {
  const graph = new ControlFlowGraph(null);
  const start = graph.newBasicBlock(BasicBlock.TYPE_START, 0, 0);
  const tryDeclaration = graph.newBasicBlock(
    BasicBlock.TYPE_TRY_DECLARATION,
    1,
    5,
  );
  const tryBody = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 5, 10);
  const handler = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 10, 15);
  const sharedEnd = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 20, 21);

  start.setNext(tryDeclaration);
  tryDeclaration.setNext(tryBody);
  tryDeclaration.addExceptionHandler("java/lang/RuntimeException", handler);
  tryBody.setNext(sharedEnd);
  handler.setNext(sharedEnd);
  sharedEnd.setNext(BasicBlock.END);

  tryDeclaration.getPredecessors().add(start);
  tryBody.getPredecessors().add(tryDeclaration);
  handler.getPredecessors().add(tryDeclaration);
  sharedEnd.getPredecessors().add(tryBody);
  sharedEnd.getPredecessors().add(handler);

  assert.equal(ControlFlowGraphReducer.reduce(graph), true);

  assert.equal(tryDeclaration.getType(), BasicBlock.TYPE_TRY);
  assert.equal(tryDeclaration.getSub1(), tryBody);
  assert.equal(tryDeclaration.getNext(), sharedEnd);
  assert.equal(tryDeclaration.getToOffset(), 15);
  assert.equal(tryBody.getNext(), BasicBlock.END);
  assert.equal(handler.getNext(), BasicBlock.END);
  assert.deepEqual(Array.from(sharedEnd.getPredecessors()), [tryDeclaration]);
  assert.equal(tryDeclaration.getExceptionHandlers().size(), 1);
  assert.equal(
    tryDeclaration.getExceptionHandlers().get(0).getBasicBlock(),
    handler,
  );
});

test("checkEclipseFinallyPattern recognizes opcode and line-number forms", () => {
  const method = new Method(
    0,
    "fixture",
    "()V",
    new Map([
      [
        "Code",
        new AttributeCode(0, 0, Uint8Array.of(167), null, null),
      ],
    ]),
    null,
  );
  const graph = new ControlFlowGraph(method);
  const tryBlock = graph.newBasicBlock(BasicBlock.TYPE_TRY_DECLARATION, 0, 0);
  const finallyBlock = graph.newBasicBlock(BasicBlock.TYPE_THROW, 2, 4);
  const next = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 5, 6);
  tryBlock.setNext(next);

  assert.equal(
    ExposedControlFlowGraphReducer.checkEclipseFinally(
      tryBlock,
      finallyBlock,
      0,
    ),
    true,
  );

  method.getAttribute<AttributeCode>("Code")!.getCode()![0] = 1;
  graph.setOffsetToLineNumbers([0, 0, 0, 20, 0, 10]);
  assert.equal(
    ExposedControlFlowGraphReducer.checkEclipseFinally(
      tryBlock,
      finallyBlock,
      0,
    ),
    true,
  );

  graph.setOffsetToLineNumbers([0, 0, 0, 10, 0, 20]);
  assert.equal(
    ExposedControlFlowGraphReducer.checkEclipseFinally(
      tryBlock,
      finallyBlock,
      0,
    ),
    false,
  );
});

function graphWithCode(code: readonly number[]): ControlFlowGraph {
  const method = new Method(
    0,
    "fixture",
    "()V",
    new Map([
      [
        "Code",
        new AttributeCode(0, 0, Uint8Array.from(code), null, null),
      ],
    ]),
    null,
  );
  return new ControlFlowGraph(method);
}

function invokeRemoveJsrAndMergeSubTry(basicBlock: BasicBlock): void {
  const reducer = ControlFlowGraphReducer as unknown as {
    removeJsrAndMergeSubTry(block: BasicBlock): void;
  };
  reducer.removeJsrAndMergeSubTry(basicBlock);
}

test("reduce trims a targeted short JSR opcode and detaches its branch", () => {
  const graph = graphWithCode([0, 0, 0, 168, 0, 0]);
  const jsr = graph.newBasicBlock(BasicBlock.TYPE_JSR, 0, 6);
  const next = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 6, 7);
  const target = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 10, 11);

  jsr.setNext(next);
  jsr.setBranch(target);
  next.setNext(BasicBlock.END);
  target.setNext(BasicBlock.END);
  next.getPredecessors().add(jsr);
  target.getPredecessors().add(jsr);

  const jsrTargets = new MutableBitSet();
  jsrTargets.set(target.getIndex());

  assert.equal(
    ControlFlowGraphReducer.reduce(new MutableBitSet(), jsr, jsrTargets),
    true,
  );
  assert.equal(jsr.getType(), BasicBlock.TYPE_STATEMENTS);
  assert.equal(jsr.getToOffset(), 3);
  assert.deepEqual(Array.from(target.getPredecessors()), []);
  assert.deepEqual(Array.from(next.getPredecessors()), [jsr]);
});

test("reduce trims a targeted wide JSR opcode", () => {
  const graph = graphWithCode([0, 0, 201, 0, 0, 0, 0]);
  const jsr = graph.newBasicBlock(BasicBlock.TYPE_JSR, 0, 7);
  const next = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 7, 8);
  const target = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 10, 11);

  jsr.setNext(next);
  jsr.setBranch(target);
  next.setNext(BasicBlock.END);
  target.setNext(BasicBlock.END);
  next.getPredecessors().add(jsr);
  target.getPredecessors().add(jsr);

  const jsrTargets = new MutableBitSet();
  jsrTargets.set(target.getIndex());

  assert.equal(
    ControlFlowGraphReducer.reduce(new MutableBitSet(), jsr, jsrTargets),
    true,
  );
  assert.equal(jsr.getType(), BasicBlock.TYPE_STATEMENTS);
  assert.equal(jsr.getToOffset(), 2);
  assert.deepEqual(Array.from(target.getPredecessors()), []);
});

test("reduce deletes a targeted standalone JSR and rewires its predecessors", () => {
  const graph = graphWithCode([168, 0, 0]);
  const predecessor = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, 0);
  const jsr = graph.newBasicBlock(BasicBlock.TYPE_JSR, 0, 3);
  const next = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 3, 4);
  const target = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 10, 11);

  predecessor.setNext(jsr);
  jsr.setNext(next);
  jsr.setBranch(target);
  next.setNext(BasicBlock.END);
  target.setNext(BasicBlock.END);
  jsr.getPredecessors().add(predecessor);
  next.getPredecessors().add(jsr);
  target.getPredecessors().add(jsr);

  const jsrTargets = new MutableBitSet();
  jsrTargets.set(target.getIndex());

  assert.equal(
    ControlFlowGraphReducer.reduce(new MutableBitSet(), jsr, jsrTargets),
    true,
  );
  assert.equal(jsr.getType(), BasicBlock.TYPE_DELETED);
  assert.equal(predecessor.getNext(), next);
  assert.deepEqual(Array.from(next.getPredecessors()), [predecessor]);
  assert.deepEqual(Array.from(target.getPredecessors()), []);
});

test("reduce aggregates duplicate JSR blocks with the same target and successor", () => {
  const graph = graphWithCode([]);
  const firstCaller = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, 1);
  const secondCaller = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 1, 2);
  const firstJsr = graph.newBasicBlock(BasicBlock.TYPE_JSR, 2, 5);
  const secondJsr = graph.newBasicBlock(BasicBlock.TYPE_JSR, 5, 8);
  const next = graph.newBasicBlock(BasicBlock.TYPE_RETURN, 8, 9);
  const target = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 10, 11);

  firstCaller.setNext(firstJsr);
  secondCaller.setNext(secondJsr);
  firstJsr.setNext(next);
  firstJsr.setBranch(target);
  secondJsr.setNext(next);
  secondJsr.setBranch(target);
  next.setNext(BasicBlock.END);
  target.setNext(BasicBlock.END);

  firstJsr.getPredecessors().add(firstCaller);
  secondJsr.getPredecessors().add(secondCaller);
  next.getPredecessors().add(firstJsr);
  next.getPredecessors().add(secondJsr);
  target.getPredecessors().add(firstJsr);
  target.getPredecessors().add(secondJsr);

  assert.equal(
    ControlFlowGraphReducer.reduce(
      new MutableBitSet(),
      firstJsr,
      new MutableBitSet(),
    ),
    true,
  );
  assert.equal(secondCaller.getNext(), firstJsr);
  assert.deepEqual(
    Array.from(firstJsr.getPredecessors()),
    [firstCaller, secondCaller],
  );
  assert.deepEqual(Array.from(next.getPredecessors()), [firstJsr]);
  assert.deepEqual(Array.from(target.getPredecessors()), [firstJsr]);
});

test("legacy try reduction merges catch-only handlers from an inner try", () => {
  const graph = new ControlFlowGraph(null);
  const parent = graph.newBasicBlock(BasicBlock.TYPE_TRY_JSR, 0, 20);
  const subTry = graph.newBasicBlock(BasicBlock.TYPE_TRY, 0, 10);
  const subBody = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, 5);
  const parentFinally = graph.newBasicBlock(BasicBlock.TYPE_THROW, 15, 16);
  const firstCatch = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 10, 11);
  const secondCatch = graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 12, 13);

  parent.setSub1(subTry);
  parent.addExceptionHandler(null, parentFinally);
  subTry.setSub1(subBody);
  subTry.addExceptionHandler("java/lang/RuntimeException", firstCatch);
  subTry.addExceptionHandler("java/lang/Error", secondCatch);
  subBody.getPredecessors().add(subTry);
  firstCatch.getPredecessors().add(subTry);
  secondCatch.getPredecessors().add(subTry);

  invokeRemoveJsrAndMergeSubTry(parent);

  assert.equal(parent.getSub1(), subBody);
  assert.deepEqual(Array.from(subBody.getPredecessors()), [parent]);
  assert.equal(parent.getExceptionHandlers().size(), 3);
  assert.deepEqual(
    Array.from(parent.getExceptionHandlers(), (handler) => [
      handler.getInternalThrowableName(),
      handler.getBasicBlock(),
    ]),
    [
      [null, parentFinally],
      ["java/lang/RuntimeException", firstCatch],
      ["java/lang/Error", secondCatch],
    ],
  );
  assert.deepEqual(Array.from(firstCatch.getPredecessors()), [parent]);
  assert.deepEqual(Array.from(secondCatch.getPredecessors()), [parent]);
});
