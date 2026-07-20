import assert from "node:assert/strict";

import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import type { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";

class SilentWatchDog {
  private readonly links = new Set<string>();

  public silentCheck(parent: BasicBlock, child: BasicBlock): boolean {
    if (!child.matchType(BasicBlock.GROUP_END)) {
      const link = `${parent.getIndex()}:${child.getIndex()}`;
      if (this.links.has(link)) {
        return false;
      }
      this.links.add(link);
    }
    return true;
  }
}

function requireBlock(
  basicBlock: BasicBlock | null,
  message: string,
): BasicBlock {
  if (basicBlock === null) {
    assert.fail(message);
  }
  return basicBlock;
}

function checkChild(
  parent: BasicBlock,
  child: BasicBlock | null,
  watchdog: SilentWatchDog,
): BasicBlock | null {
  const requiredChild = requireBlock(
    child,
    `#${parent.getIndex()} has a null traversed child`,
  );
  if (
    !requiredChild.matchType(BasicBlock.GROUP_END) &&
    !watchdog.silentCheck(parent, requiredChild)
  ) {
    return parent;
  }
  return checkBasicBlock(requiredChild, watchdog);
}

function checkBasicBlock(
  basicBlock: BasicBlock | null,
  watchdog: SilentWatchDog,
): BasicBlock | null {
  if (
    basicBlock === null ||
    basicBlock.matchType(
      BasicBlock.TYPE_END |
        BasicBlock.TYPE_SWITCH_BREAK |
        BasicBlock.TYPE_LOOP_START |
        BasicBlock.TYPE_LOOP_CONTINUE |
        BasicBlock.TYPE_LOOP_END |
        BasicBlock.TYPE_RETURN,
    )
  ) {
    return null;
  }

  let result: BasicBlock | null;
  const checkHandlersAndNext = (): BasicBlock | null => {
    for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
      const handlerResult = checkChild(
        basicBlock,
        exceptionHandler.getBasicBlock(),
        watchdog,
      );
      if (handlerResult !== null) {
        return handlerResult;
      }
    }
    return checkChild(basicBlock, basicBlock.getNext(), watchdog);
  };
  const checkConditionLoopAndNext = (): BasicBlock | null => {
    const conditionResult = checkChild(
      basicBlock,
      basicBlock.getCondition(),
      watchdog,
    );
    if (conditionResult !== null) {
      return conditionResult;
    }
    const loopResult = checkChild(basicBlock, basicBlock.getSub1(), watchdog);
    if (loopResult !== null) {
      return loopResult;
    }
    return checkChild(basicBlock, basicBlock.getNext(), watchdog);
  };

  switch (basicBlock.getType()) {
    case BasicBlock.TYPE_DELETED:
      return basicBlock;
    case BasicBlock.TYPE_SWITCH_DECLARATION:
    case BasicBlock.TYPE_SWITCH:
      for (const switchCase of basicBlock.getSwitchCases()) {
        result = checkChild(
          basicBlock,
          switchCase.getBasicBlock(),
          watchdog,
        );
        if (result !== null) {
          return result;
        }
      }
      return null;
    case BasicBlock.TYPE_TRY:
    case BasicBlock.TYPE_TRY_JSR:
      result = checkChild(basicBlock, basicBlock.getSub1(), watchdog);
      return result ?? checkHandlersAndNext();
    case BasicBlock.TYPE_TRY_DECLARATION:
      return checkHandlersAndNext();
    case BasicBlock.TYPE_CONDITIONAL_BRANCH:
    case BasicBlock.TYPE_JSR:
      result = checkChild(basicBlock, basicBlock.getNext(), watchdog);
      if (result !== null) {
        return result;
      }
      return checkChild(basicBlock, basicBlock.getBranch(), watchdog);
    case BasicBlock.TYPE_IF_ELSE:
    case BasicBlock.TYPE_TERNARY_OPERATOR:
      result = checkChild(basicBlock, basicBlock.getSub2(), watchdog);
      return result ?? checkConditionLoopAndNext();
    case BasicBlock.TYPE_IF:
      return checkConditionLoopAndNext();
    case BasicBlock.TYPE_LOOP:
      result = checkChild(basicBlock, basicBlock.getSub1(), watchdog);
      if (result !== null) {
        return result;
      }
      return checkChild(basicBlock, basicBlock.getNext(), watchdog);
    case BasicBlock.TYPE_START:
    case BasicBlock.TYPE_STATEMENTS:
    case BasicBlock.TYPE_GOTO:
      return checkChild(basicBlock, basicBlock.getNext(), watchdog);
    default:
      return null;
  }
}

/** Exact TypeScript translation of ControlFlowGraphTest.checkFinalCFG. */
export function assertFinalControlFlowGraph(cfg: ControlFlowGraph): void {
  const list = cfg.getBasicBlocks();

  for (let index = 0; index < list.size(); index++) {
    const basicBlock = list.get(index);
    if (basicBlock.getType() === BasicBlock.TYPE_DELETED) {
      continue;
    }

    assert.equal(
      basicBlock.getIndex(),
      index,
      `#${basicBlock.getIndex()} contains an invalid index`,
    );
    assert.notEqual(
      basicBlock.getType(),
      BasicBlock.TYPE_TRY_DECLARATION,
      `#${basicBlock.getIndex()} is a TRY_DECLARATION -> reduction failed`,
    );
    assert.notEqual(
      basicBlock.getType(),
      BasicBlock.TYPE_SWITCH_DECLARATION,
      `#${basicBlock.getIndex()} is a SWITCH_DECLARATION -> reduction failed`,
    );
    assert.notEqual(
      basicBlock.getType(),
      BasicBlock.TYPE_CONDITIONAL_BRANCH,
      `#${basicBlock.getIndex()} is a CONDITIONAL -> reduction failed`,
    );
    assert.notEqual(
      basicBlock.getType(),
      BasicBlock.TYPE_GOTO,
      `#${basicBlock.getIndex()} is a GOTO -> reduction failed`,
    );

    if (!basicBlock.matchType(BasicBlock.GROUP_CONDITION)) {
      for (const predecessor of basicBlock.getPredecessors()) {
        assert.equal(
          predecessor.contains(basicBlock),
          true,
          `#${predecessor.getIndex()} is a predecessor of #${basicBlock.getIndex()} but #${predecessor.getIndex()} does not refer it`,
        );
      }
    }

    if (
      basicBlock.matchType(BasicBlock.TYPE_IF | BasicBlock.TYPE_IF_ELSE)
    ) {
      assert.notEqual(
        basicBlock.getSub1(),
        basicBlock,
        `#${basicBlock.getIndex()} is a IF or a IF_ELSE with a 'then' branch jumping to itself`,
      );
    }
    if (basicBlock.getType() === BasicBlock.TYPE_IF_ELSE) {
      assert.notEqual(
        basicBlock.getSub2(),
        basicBlock,
        `#${basicBlock.getIndex()} is a IF_ELSE with a 'else' branch jumping to itself`,
      );
    }

    if (
      basicBlock.matchType(BasicBlock.TYPE_TRY | BasicBlock.TYPE_TRY_JSR)
    ) {
      let containsFinally = false;
      const exceptionNames = new Set<string>();
      let maxOffset = 0;

      for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
        const name = exceptionHandler.getInternalThrowableName();
        const handlerBlock = exceptionHandler.getBasicBlock();
        const offset = handlerBlock.getFromOffset();

        if (name === null) {
          assert.equal(
            containsFinally,
            false,
            `#${basicBlock.getIndex()} contains multiple finally handlers`,
          );
          containsFinally = true;
        } else {
          assert.equal(
            exceptionNames.has(name),
            false,
            `#${basicBlock.getIndex()} contains multiple handlers for ${name}`,
          );
          exceptionNames.add(name);
        }

        assert.equal(
          handlerBlock.matchType(BasicBlock.GROUP_CONDITION),
          false,
          `#${basicBlock.getIndex()} have an invalid exception handler`,
        );
        if (maxOffset < offset) {
          maxOffset = offset;
        }
      }

      for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
        let handlerBlock = exceptionHandler.getBasicBlock();
        let offset = handlerBlock.getFromOffset();

        if (maxOffset !== offset) {
          let next = requireBlock(
            handlerBlock.getNext(),
            `#${handlerBlock.getIndex()} has a null handler successor`,
          );
          while (
            handlerBlock !== next &&
            next.matchType(
              BasicBlock.GROUP_SINGLE_SUCCESSOR |
                BasicBlock.TYPE_RETURN |
                BasicBlock.TYPE_RETURN_VALUE |
                BasicBlock.TYPE_THROW,
            ) &&
            next.getPredecessors().size() === 1
          ) {
            handlerBlock = next;
            next = requireBlock(
              next.getNext(),
              `#${next.getIndex()} has a null handler successor`,
            );
            offset = handlerBlock.getFromOffset();
          }

          assert.equal(
            offset < maxOffset,
            true,
            `#${basicBlock.getIndex()} is a TRY or TRY_WITH_JST -> #${exceptionHandler.getBasicBlock().getIndex()} handler reduction failed`,
          );
        }
      }
    }

    if (basicBlock.getType() === BasicBlock.TYPE_SWITCH) {
      for (const switchCase of basicBlock.getSwitchCases()) {
        assert.equal(
          switchCase
            .getBasicBlock()
            .matchType(BasicBlock.GROUP_CONDITION),
          false,
          `#${basicBlock.getIndex()} have an invalid switch case`,
        );
      }
    }

    if (!basicBlock.matchType(BasicBlock.GROUP_CONDITION)) {
      const references = [
        ["next", basicBlock.getNext()],
        ["branch", basicBlock.getBranch()],
        ["sub1", basicBlock.getSub1()],
        ["sub2", basicBlock.getSub2()],
      ] as const;
      for (const [name, referencedBlock] of references) {
        assert.equal(
          referencedBlock === null ||
            !referencedBlock.matchType(BasicBlock.GROUP_CONDITION),
          true,
          `#${basicBlock.getIndex()} have an invalid ${name} basic block`,
        );
      }
    }
  }

  const result = checkBasicBlock(cfg.getStart(), new SilentWatchDog());
  assert.equal(
    result !== null && result.getType() === BasicBlock.TYPE_DELETED,
    false,
    "DELETED basic block detected -> reduction failed",
  );
  assert.equal(
    result !== null && result.getType() !== BasicBlock.TYPE_DELETED,
    false,
    "Cycle detected -> reduction failed",
  );
}
