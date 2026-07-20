/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { UNKNOWN_LINE_NUMBER } from "../../../../model/javasyntax/expression/Expression.ts";
import {
  BasicBlock,
  BasicBlockSet,
  BasicBlockSwitchCase,
} from "../model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../model/cfg/ControlFlowGraph.ts";
import { ByteCodeUtil } from "./ByteCodeUtil.ts";
import { WatchDog } from "./WatchDog.ts";
import { JavaBitSet } from "./JavaBitSet.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

/** Java-shaped operations consumed by the public reducer traversal overload. */
export interface ReducerBitSet {
  get(index: number): boolean;
  set(index: number): void;
}

function copyReducerBitSet(
  source: ReducerBitSet,
  graph: ControlFlowGraph,
): JavaBitSet {
  const copy = new JavaBitSet(graph.getBasicBlocks().size());
  for (const block of graph.getBasicBlocks()) {
    const index = block.getIndex();
    if (index >= 0 && source.get(index)) {
      copy.set(index);
    }
  }
  return copy;
}

function requireBlock(block: BasicBlock | null): BasicBlock {
  if (block === null) {
    throw javaError("NullPointerException");
  }
  return block;
}

function requireGraph(graph: ControlFlowGraph | null): ControlFlowGraph {
  if (graph === null) {
    throw javaError("NullPointerException");
  }
  return graph;
}

function readCodeByte(code: Uint8Array, index: number): number {
  const normalized = index | 0;
  if (normalized < 0 || normalized >= code.length) {
    throw javaError(
      "ArrayIndexOutOfBoundsException",
      `Index ${normalized} out of bounds for length ${code.length}`,
    );
  }
  return code[normalized] as number;
}

/** Conditional, ternary, switch, try, and legacy JSR subset of the attached Java reducer. */
export class ControlFlowGraphReducer {
  public static reduce(cfg: ControlFlowGraph): boolean;
  public static reduce(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    jsrTargets: ReducerBitSet,
  ): boolean;
  public static reduce(
    cfgOrVisited: ControlFlowGraph | ReducerBitSet,
    basicBlock?: BasicBlock,
    jsrTargets?: ReducerBitSet,
  ): boolean {
    if (cfgOrVisited instanceof ControlFlowGraph) {
      const cfg = cfgOrVisited;
      const visited = new JavaBitSet(cfg.getBasicBlocks().size());
      return this.reduceBlock(visited, cfg.getStart(), new JavaBitSet());
    }

    if (basicBlock === undefined || jsrTargets === undefined) {
      throw javaError("NullPointerException");
    }
    return this.reduceBlock(cfgOrVisited, basicBlock, jsrTargets);
  }

  protected static reduceBlock(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    jsrTargets: ReducerBitSet,
  ): boolean {
    if (
      !basicBlock.matchType(BasicBlock.GROUP_END) &&
      !visited.get(basicBlock.getIndex())
    ) {
      visited.set(basicBlock.getIndex());

      switch (basicBlock.getType()) {
        case BasicBlock.TYPE_START:
        case BasicBlock.TYPE_STATEMENTS:
        case BasicBlock.TYPE_IF:
        case BasicBlock.TYPE_IF_ELSE:
        case BasicBlock.TYPE_SWITCH:
        case BasicBlock.TYPE_TRY:
        case BasicBlock.TYPE_TRY_JSR:
        case BasicBlock.TYPE_TRY_ECLIPSE:
        case BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR:
          return this.reduceBlock(
            visited,
            requireBlock(basicBlock.getNext()),
            jsrTargets,
          );
        case BasicBlock.TYPE_CONDITIONAL_BRANCH:
        case BasicBlock.TYPE_CONDITION:
        case BasicBlock.TYPE_CONDITION_OR:
        case BasicBlock.TYPE_CONDITION_AND:
        case BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR:
          return this.reduceConditionalBranch(
            visited,
            basicBlock,
            jsrTargets,
          );
        case BasicBlock.TYPE_SWITCH_DECLARATION:
          return this.reduceSwitchDeclaration(visited, basicBlock, jsrTargets);
        case BasicBlock.TYPE_TRY_DECLARATION:
          return this.reduceTryDeclaration(visited, basicBlock, jsrTargets);
        case BasicBlock.TYPE_JSR:
          return this.reduceJsr(visited, basicBlock, jsrTargets);
        case BasicBlock.TYPE_LOOP:
          return this.reduceLoop(visited, basicBlock, jsrTargets);
      }
    }

    return true;
  }

  protected static reduceLoop(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    jsrTargets: ReducerBitSet,
  ): boolean {
    const graph = requireGraph(basicBlock.getControlFlowGraph());
    const originalVisited = copyReducerBitSet(visited, graph);
    let reduced = this.reduceBlock(
      visited,
      requireBlock(basicBlock.getSub1()),
      jsrTargets,
    );
    let activeVisited = visited;

    if (!reduced) {
      let visitedMembers = new JavaBitSet();
      const updateBasicBlock =
        this.searchUpdateBlockAndCreateContinueLoop(
          visitedMembers,
          requireBlock(basicBlock.getSub1()),
        );

      activeVisited = copyReducerBitSet(originalVisited, graph);
      reduced = this.reduceBlock(
        activeVisited,
        requireBlock(basicBlock.getSub1()),
        jsrTargets,
      );

      if (updateBasicBlock !== null) {
        this.removeLastContinueLoop(
          requireBlock(requireBlock(basicBlock.getSub1()).getSub1()),
        );

        const body = requireBlock(basicBlock.getSub1());
        const ifBasicBlock = graph.newBasicBlock(
          BasicBlock.TYPE_IF,
          body.getFromOffset(),
          basicBlock.getToOffset(),
        );

        ifBasicBlock.setCondition(BasicBlock.END);
        ifBasicBlock.setSub1(body);
        ifBasicBlock.setNext(updateBasicBlock);
        updateBasicBlock.getPredecessors().add(ifBasicBlock);
        basicBlock.setSub1(ifBasicBlock);
      }

      if (!reduced) {
        visitedMembers = new JavaBitSet();
        const conditionalBranch = this.getLastConditionalBranch(
          visitedMembers,
          requireBlock(basicBlock.getSub1()),
        );

        if (
          conditionalBranch !== null &&
          conditionalBranch.getNext() === BasicBlock.LOOP_START
        ) {
          visitedMembers = new JavaBitSet();
          visitedMembers.set(conditionalBranch.getIndex());
          this.changeEndLoopToJump(
            visitedMembers,
            requireBlock(basicBlock.getNext()),
            requireBlock(basicBlock.getSub1()),
          );

          const newLoopBasicBlock = graph.newBasicBlock(basicBlock);
          const predecessors = conditionalBranch.getPredecessors();

          for (const predecessor of predecessors) {
            predecessor.replace(conditionalBranch, BasicBlock.LOOP_END);
          }

          newLoopBasicBlock.setNext(conditionalBranch);
          predecessors.clear();
          predecessors.add(newLoopBasicBlock);
          basicBlock.setSub1(newLoopBasicBlock);

          visitedMembers = new JavaBitSet();
          reduced = this.reduceBlock(
            visitedMembers,
            newLoopBasicBlock,
            jsrTargets,
          );
        }
      }
    }

    const nextReduced = this.reduceBlock(
      activeVisited,
      requireBlock(basicBlock.getNext()),
      jsrTargets,
    );
    return reduced && nextReduced;
  }

  protected static removeLastContinueLoop(basicBlock: BasicBlock): void {
    const visited = new JavaBitSet();
    let current = basicBlock;
    let next = requireBlock(current.getNext());

    while (
      !next.matchType(BasicBlock.GROUP_END) &&
      !visited.get(next.getIndex())
    ) {
      visited.set(next.getIndex());
      current = next;
      next = requireBlock(current.getNext());
    }

    if (next === BasicBlock.LOOP_CONTINUE) {
      current.setNext(BasicBlock.END);
    }
  }

  protected static getLastConditionalBranch(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
  ): BasicBlock | null {
    if (
      !basicBlock.matchType(BasicBlock.GROUP_END) &&
      !visited.get(basicBlock.getIndex())
    ) {
      visited.set(basicBlock.getIndex());

      switch (basicBlock.getType()) {
        case BasicBlock.TYPE_START:
        case BasicBlock.TYPE_STATEMENTS:
        case BasicBlock.TYPE_SWITCH_DECLARATION:
        case BasicBlock.TYPE_TRY_DECLARATION:
        case BasicBlock.TYPE_JSR:
        case BasicBlock.TYPE_LOOP:
        case BasicBlock.TYPE_IF_ELSE:
        case BasicBlock.TYPE_SWITCH:
        case BasicBlock.TYPE_TRY:
        case BasicBlock.TYPE_TRY_JSR:
        case BasicBlock.TYPE_TRY_ECLIPSE:
          return this.getLastConditionalBranch(
            visited,
            requireBlock(basicBlock.getNext()),
          );
        case BasicBlock.TYPE_IF:
        case BasicBlock.TYPE_CONDITIONAL_BRANCH:
        case BasicBlock.TYPE_CONDITION:
        case BasicBlock.TYPE_CONDITION_OR:
        case BasicBlock.TYPE_CONDITION_AND: {
          const branchResult = this.getLastConditionalBranch(
            visited,
            requireBlock(basicBlock.getBranch()),
          );
          if (branchResult !== null) {
            return branchResult;
          }

          const nextResult = this.getLastConditionalBranch(
            visited,
            requireBlock(basicBlock.getNext()),
          );
          return nextResult ?? basicBlock;
        }
      }
    }

    return null;
  }

  protected static searchUpdateBlockAndCreateContinueLoop(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
  ): BasicBlock | null;
  protected static searchUpdateBlockAndCreateContinueLoop(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    subBasicBlock: BasicBlock | null,
  ): BasicBlock | null;
  protected static searchUpdateBlockAndCreateContinueLoop(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    subBasicBlock?: BasicBlock | null,
  ): BasicBlock | null {
    if (subBasicBlock !== undefined) {
      if (subBasicBlock !== null) {
        if (basicBlock.getFromOffset() < subBasicBlock.getFromOffset()) {
          if (basicBlock.getFirstLineNumber() === UNKNOWN_LINE_NUMBER) {
            if (
              subBasicBlock.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR) &&
              requireBlock(subBasicBlock.getNext()).getType() ===
                BasicBlock.TYPE_LOOP_START
            ) {
              let stackDepth = ByteCodeUtil.evalStackDepth(subBasicBlock);
              let updateBlock = subBasicBlock;

              while (stackDepth !== 0) {
                const predecessors = updateBlock.getPredecessors();
                if (predecessors.size() !== 1) {
                  break;
                }
                updateBlock = predecessors.iterator().next();
                stackDepth =
                  (stackDepth + ByteCodeUtil.evalStackDepth(updateBlock)) | 0;
              }

              this.removePredecessors(updateBlock);
              return updateBlock;
            }
          } else if (
            basicBlock.getFirstLineNumber() >
            subBasicBlock.getFirstLineNumber()
          ) {
            this.removePredecessors(subBasicBlock);
            return subBasicBlock;
          }
        }

        return this.searchUpdateBlockAndCreateContinueLoop(
          visited,
          subBasicBlock,
        );
      }

      return null;
    }

    let updateBasicBlock: BasicBlock | null = null;

    if (
      !basicBlock.matchType(BasicBlock.GROUP_END) &&
      !visited.get(basicBlock.getIndex())
    ) {
      visited.set(basicBlock.getIndex());

      switch (basicBlock.getType()) {
        case BasicBlock.TYPE_CONDITIONAL_BRANCH:
        case BasicBlock.TYPE_JSR:
        case BasicBlock.TYPE_CONDITION:
        case BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR:
          updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
            visited,
            basicBlock,
            basicBlock.getBranch(),
          );
          if (updateBasicBlock === null) {
            updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
              visited,
              basicBlock,
              basicBlock.getNext(),
            );
          }
          break;
        case BasicBlock.TYPE_START:
        case BasicBlock.TYPE_STATEMENTS:
        case BasicBlock.TYPE_GOTO:
        case BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR:
        case BasicBlock.TYPE_LOOP:
          updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
            visited,
            basicBlock,
            basicBlock.getNext(),
          );
          break;
        case BasicBlock.TYPE_TRY:
        case BasicBlock.TYPE_TRY_JSR:
        case BasicBlock.TYPE_TRY_ECLIPSE:
          updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
            visited,
            basicBlock,
            basicBlock.getSub1(),
          );
          for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
            if (updateBasicBlock === null) {
              updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
                visited,
                basicBlock,
                exceptionHandler.getBasicBlock(),
              );
            }
          }
          if (updateBasicBlock === null) {
            updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
              visited,
              basicBlock,
              basicBlock.getNext(),
            );
          }
          break;
        case BasicBlock.TYPE_TRY_DECLARATION:
          for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
            if (updateBasicBlock === null) {
              updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
                visited,
                basicBlock,
                exceptionHandler.getBasicBlock(),
              );
            }
          }
          if (updateBasicBlock === null) {
            updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
              visited,
              basicBlock,
              basicBlock.getNext(),
            );
          }
          break;
        case BasicBlock.TYPE_IF_ELSE:
        case BasicBlock.TYPE_TERNARY_OPERATOR:
          updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
            visited,
            basicBlock,
            basicBlock.getSub2(),
          );
          if (updateBasicBlock === null) {
            updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
              visited,
              basicBlock,
              basicBlock.getSub1(),
            );
          }
          if (updateBasicBlock === null) {
            updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
              visited,
              basicBlock,
              basicBlock.getNext(),
            );
          }
          break;
        case BasicBlock.TYPE_IF:
          updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
            visited,
            basicBlock,
            basicBlock.getSub1(),
          );
          if (updateBasicBlock === null) {
            updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
              visited,
              basicBlock,
              basicBlock.getNext(),
            );
          }
          break;
        case BasicBlock.TYPE_CONDITION_OR:
        case BasicBlock.TYPE_CONDITION_AND:
          updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
            visited,
            basicBlock,
            basicBlock.getSub1(),
          );
          if (updateBasicBlock === null) {
            updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
              visited,
              basicBlock,
              basicBlock.getSub2(),
            );
          }
          break;
        case BasicBlock.TYPE_SWITCH:
          updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
            visited,
            basicBlock,
            basicBlock.getNext(),
          );
          for (const switchCase of basicBlock.getSwitchCases()) {
            if (updateBasicBlock === null) {
              updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
                visited,
                basicBlock,
                switchCase.getBasicBlock(),
              );
            }
          }
          break;
        case BasicBlock.TYPE_SWITCH_DECLARATION:
          for (const switchCase of basicBlock.getSwitchCases()) {
            if (updateBasicBlock === null) {
              updateBasicBlock = this.searchUpdateBlockAndCreateContinueLoop(
                visited,
                basicBlock,
                switchCase.getBasicBlock(),
              );
            }
          }
          break;
      }
    }

    return updateBasicBlock;
  }

  protected static removePredecessors(basicBlock: BasicBlock): void {
    const predecessors = basicBlock.getPredecessors();
    const iterator = predecessors.iterator();

    while (iterator.hasNext()) {
      iterator.next().replace(basicBlock, BasicBlock.LOOP_CONTINUE);
    }

    predecessors.clear();
  }

  protected static changeEndLoopToJump(
    visited: ReducerBitSet,
    target: BasicBlock,
    basicBlock: BasicBlock,
  ): void {
    if (
      !basicBlock.matchType(BasicBlock.GROUP_END) &&
      !visited.get(basicBlock.getIndex())
    ) {
      visited.set(basicBlock.getIndex());

      switch (basicBlock.getType()) {
        case BasicBlock.TYPE_CONDITIONAL_BRANCH:
        case BasicBlock.TYPE_JSR:
        case BasicBlock.TYPE_CONDITION:
          if (basicBlock.getBranch() === BasicBlock.LOOP_END) {
            basicBlock.setBranch(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getBranch()),
            );
          }
          if (basicBlock.getNext() === BasicBlock.LOOP_END) {
            basicBlock.setNext(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getNext()),
            );
          }
          break;
        case BasicBlock.TYPE_START:
        case BasicBlock.TYPE_STATEMENTS:
        case BasicBlock.TYPE_GOTO:
        case BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR:
        case BasicBlock.TYPE_LOOP:
          if (basicBlock.getNext() === BasicBlock.LOOP_END) {
            basicBlock.setNext(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getNext()),
            );
          }
          break;
        case BasicBlock.TYPE_TRY:
        case BasicBlock.TYPE_TRY_JSR:
        case BasicBlock.TYPE_TRY_ECLIPSE:
          if (basicBlock.getSub1() === BasicBlock.LOOP_END) {
            basicBlock.setSub1(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getSub1()),
            );
          }
          for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
            if (exceptionHandler.getBasicBlock() === BasicBlock.LOOP_END) {
              exceptionHandler.setBasicBlock(
                this.newJumpBasicBlock(basicBlock, target),
              );
            } else {
              this.changeEndLoopToJump(
                visited,
                target,
                exceptionHandler.getBasicBlock(),
              );
            }
          }
          break;
        case BasicBlock.TYPE_TRY_DECLARATION:
          for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
            if (exceptionHandler.getBasicBlock() === BasicBlock.LOOP_END) {
              exceptionHandler.setBasicBlock(
                this.newJumpBasicBlock(basicBlock, target),
              );
            } else {
              this.changeEndLoopToJump(
                visited,
                target,
                exceptionHandler.getBasicBlock(),
              );
            }
          }
          break;
        case BasicBlock.TYPE_IF_ELSE:
        case BasicBlock.TYPE_TERNARY_OPERATOR:
          if (basicBlock.getSub2() === BasicBlock.LOOP_END) {
            basicBlock.setSub2(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getSub2()),
            );
          }
          if (basicBlock.getSub1() === BasicBlock.LOOP_END) {
            basicBlock.setSub1(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getSub1()),
            );
          }
          if (basicBlock.getNext() === BasicBlock.LOOP_END) {
            basicBlock.setNext(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getNext()),
            );
          }
          break;
        case BasicBlock.TYPE_IF:
          if (basicBlock.getSub1() === BasicBlock.LOOP_END) {
            basicBlock.setSub1(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getSub1()),
            );
          }
          if (basicBlock.getNext() === BasicBlock.LOOP_END) {
            basicBlock.setNext(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getNext()),
            );
          }
          break;
        case BasicBlock.TYPE_CONDITION_OR:
        case BasicBlock.TYPE_CONDITION_AND:
          if (basicBlock.getSub1() === BasicBlock.LOOP_END) {
            basicBlock.setSub1(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getSub1()),
            );
          }
          if (basicBlock.getSub2() === BasicBlock.LOOP_END) {
            basicBlock.setSub2(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getSub2()),
            );
          }
          break;
        case BasicBlock.TYPE_SWITCH:
          if (basicBlock.getNext() === BasicBlock.LOOP_END) {
            basicBlock.setNext(this.newJumpBasicBlock(basicBlock, target));
          } else {
            this.changeEndLoopToJump(
              visited,
              target,
              requireBlock(basicBlock.getNext()),
            );
          }
          for (const switchCase of basicBlock.getSwitchCases()) {
            if (switchCase.getBasicBlock() === BasicBlock.LOOP_END) {
              switchCase.setBasicBlock(
                this.newJumpBasicBlock(basicBlock, target),
              );
            } else {
              this.changeEndLoopToJump(
                visited,
                target,
                switchCase.getBasicBlock(),
              );
            }
          }
          break;
        case BasicBlock.TYPE_SWITCH_DECLARATION:
          for (const switchCase of basicBlock.getSwitchCases()) {
            if (switchCase.getBasicBlock() === BasicBlock.LOOP_END) {
              switchCase.setBasicBlock(
                this.newJumpBasicBlock(basicBlock, target),
              );
            } else {
              this.changeEndLoopToJump(
                visited,
                target,
                switchCase.getBasicBlock(),
              );
            }
          }
          break;
      }
    }
  }

  protected static newJumpBasicBlock(
    basicBlock: BasicBlock,
    target: BasicBlock,
  ): BasicBlock {
    const predecessors = new BasicBlockSet([basicBlock]);
    target.getPredecessors().remove(basicBlock);
    return requireGraph(basicBlock.getControlFlowGraph()).newBasicBlock(
      BasicBlock.TYPE_JUMP,
      basicBlock.getFromOffset(),
      target.getFromOffset(),
      predecessors,
    );
  }

  protected static reduceSwitchDeclaration(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    jsrTargets: ReducerBitSet,
  ): boolean {
    let defaultSwitchCase: BasicBlockSwitchCase | null = null;
    let lastSwitchCase: BasicBlockSwitchCase | null = null;
    let maxOffset = -1;

    for (const switchCase of basicBlock.getSwitchCases()) {
      if (maxOffset < switchCase.getOffset()) {
        maxOffset = switchCase.getOffset();
      }

      if (switchCase.isDefaultCase()) {
        defaultSwitchCase = switchCase;
      } else {
        lastSwitchCase = switchCase;
      }
    }

    if (lastSwitchCase === null) {
      lastSwitchCase = defaultSwitchCase;
    }

    let lastSwitchCaseBasicBlock: BasicBlock | null = null;
    const switchVisited = new JavaBitSet();
    const ends = new BasicBlockSet();

    for (const switchCase of basicBlock.getSwitchCases()) {
      const caseBlock = switchCase.getBasicBlock();

      if (switchCase.getOffset() === maxOffset) {
        lastSwitchCaseBasicBlock = caseBlock;
      } else {
        this.visit(switchVisited, caseBlock, maxOffset, ends);
      }
    }

    let end = BasicBlock.END;

    for (const candidate of ends) {
      if (
        end === BasicBlock.END ||
        end.getFromOffset() < candidate.getFromOffset()
      ) {
        end = candidate;
      }
    }

    if (end === BasicBlock.END) {
      const requiredLastSwitchCase = this.requireSwitchCase(lastSwitchCase);
      if (
        requiredLastSwitchCase.getBasicBlock() ===
          lastSwitchCaseBasicBlock &&
        this.searchLoopStart(basicBlock, maxOffset)
      ) {
        this.replaceLoopStartWithSwitchBreak(new JavaBitSet(), basicBlock);
        end = BasicBlock.LOOP_START;
        this.requireSwitchCase(defaultSwitchCase).setBasicBlock(end);
      } else {
        end = requireBlock(lastSwitchCaseBasicBlock);
      }
    } else {
      this.visit(
        switchVisited,
        requireBlock(lastSwitchCaseBasicBlock),
        end.getFromOffset(),
        ends,
      );
    }

    const endPredecessors = end.getPredecessors();
    const endPredecessorIterator = endPredecessors.iterator();

    while (endPredecessorIterator.hasNext()) {
      const endPredecessor = endPredecessorIterator.next();

      if (switchVisited.get(endPredecessor.getIndex())) {
        endPredecessor.replace(end, BasicBlock.SWITCH_BREAK);
        endPredecessorIterator.remove();
      }
    }

    if (this.requireSwitchCase(defaultSwitchCase).getBasicBlock() === end) {
      const iterator = basicBlock.getSwitchCases().iterator();
      while (iterator.hasNext()) {
        if (iterator.next().getBasicBlock() === end) {
          iterator.remove();
        }
      }
    } else {
      for (const switchCase of basicBlock.getSwitchCases()) {
        if (switchCase.getBasicBlock() === end) {
          switchCase.setBasicBlock(BasicBlock.SWITCH_BREAK);
        }
      }
    }

    let reduced = true;

    for (const switchCase of basicBlock.getSwitchCases()) {
      const caseReduced = this.reduceBlock(
        visited,
        switchCase.getBasicBlock(),
        jsrTargets,
      );
      reduced = reduced && caseReduced;
    }

    for (const switchCase of basicBlock.getSwitchCases()) {
      const caseBlock = switchCase.getBasicBlock();
      const predecessors = caseBlock.getPredecessors();

      if (predecessors.size() > 1) {
        const predecessorIterator = predecessors.iterator();

        while (predecessorIterator.hasNext()) {
          const predecessor = predecessorIterator.next();

          if (predecessor !== basicBlock) {
            predecessor.replace(caseBlock, BasicBlock.END);
            predecessorIterator.remove();
          }
        }
      }
    }

    basicBlock.setType(BasicBlock.TYPE_SWITCH);
    basicBlock.setNext(end);
    endPredecessors.add(basicBlock);

    const nextReduced = this.reduceBlock(visited, end, jsrTargets);
    return reduced && nextReduced;
  }

  protected static requireSwitchCase(
    switchCase: BasicBlockSwitchCase | null,
  ): BasicBlockSwitchCase {
    if (switchCase === null) {
      throw javaError("NullPointerException");
    }
    return switchCase;
  }

  protected static searchLoopStart(
    basicBlock: BasicBlock,
    maxOffset: number,
  ): boolean {
    const watchdog = new WatchDog();

    for (const switchCase of basicBlock.getSwitchCases()) {
      let current = switchCase.getBasicBlock();

      watchdog.clear();

      while (current.getFromOffset() < maxOffset) {
        if (current === BasicBlock.LOOP_START) {
          return true;
        }

        if (
          current.matchType(BasicBlock.GROUP_END | BasicBlock.GROUP_CONDITION)
        ) {
          break;
        }

        let next: BasicBlock | null = null;

        if (current.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)) {
          next = current.getNext();
        } else if (current.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
          next = current.getBranch();
        } else if (current.getType() === BasicBlock.TYPE_SWITCH_DECLARATION) {
          let maximum = current.getFromOffset();

          for (const nestedSwitchCase of current.getSwitchCases()) {
            const nestedCaseBlock = nestedSwitchCase.getBasicBlock();
            if (maximum < nestedCaseBlock.getFromOffset()) {
              next = nestedCaseBlock;
              maximum = nestedCaseBlock.getFromOffset();
            }
          }
        }

        if (current === next) {
          break;
        }

        const requiredNext = requireBlock(next);
        watchdog.check(current, requiredNext);
        current = requiredNext;
      }
    }

    return false;
  }

  protected static reduceTryDeclaration(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    jsrTargets: ReducerBitSet,
  ): boolean {
    let reduced = true;
    let finallyBlock: BasicBlock | null = null;

    for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
      if (exceptionHandler.getInternalThrowableName() === null) {
        reduced = this.reduceBlock(
          visited,
          exceptionHandler.getBasicBlock(),
          jsrTargets,
        );
        finallyBlock = exceptionHandler.getBasicBlock();
        break;
      }
    }

    const jsrTarget = this.searchJsrTarget(basicBlock, jsrTargets);
    const tryBodyReduced = this.reduceBlock(
      visited,
      requireBlock(basicBlock.getNext()),
      jsrTargets,
    );
    reduced = reduced && tryBodyReduced;

    let tryBlock = requireBlock(basicBlock.getNext());
    if (tryBlock.matchType(BasicBlock.GROUP_SYNTHETIC)) {
      return false;
    }

    let maxOffset = basicBlock.getFromOffset();
    let tryWithResources = true;
    let tryWithResourcesBlock: BasicBlock | null = null;

    for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
      if (exceptionHandler.getInternalThrowableName() !== null) {
        const handlerReduced = this.reduceBlock(
          visited,
          exceptionHandler.getBasicBlock(),
          jsrTargets,
        );
        reduced = reduced && handlerReduced;
      }

      const handlerBlock = exceptionHandler.getBasicBlock();
      if (handlerBlock.matchType(BasicBlock.GROUP_SYNTHETIC)) {
        return false;
      }

      if (maxOffset < handlerBlock.getFromOffset()) {
        maxOffset = handlerBlock.getFromOffset();
      }

      if (tryWithResources) {
        const predecessors = handlerBlock.getPredecessors();
        if (predecessors.size() === 1) {
          tryWithResources = false;
        } else if (tryWithResourcesBlock === null) {
          for (const predecessor of predecessors) {
            if (predecessor !== basicBlock) {
              tryWithResourcesBlock = predecessor;
              break;
            }
          }
        } else if (!predecessors.contains(tryWithResourcesBlock)) {
          tryWithResources = false;
        }
      }
    }

    if (tryWithResources) {
      for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
        exceptionHandler.getBasicBlock().getPredecessors().remove(basicBlock);
      }
      for (const predecessor of basicBlock.getPredecessors()) {
        predecessor.replace(basicBlock, tryBlock);
        tryBlock.replace(basicBlock, predecessor);
      }
      basicBlock.setType(BasicBlock.TYPE_DELETED);
    } else if (reduced) {
      const end = this.searchEndBlock(basicBlock, maxOffset);
      this.updateBlock(tryBlock, end, maxOffset);

      if (
        finallyBlock !== null &&
        basicBlock.getExceptionHandlers().size() === 1 &&
        tryBlock.getType() === BasicBlock.TYPE_TRY &&
        tryBlock.getNext() === BasicBlock.END &&
        basicBlock.getFromOffset() === tryBlock.getFromOffset() &&
        !this.containsFinally(tryBlock)
      ) {
        basicBlock
          .getExceptionHandlers()
          .addAll(0, tryBlock.getExceptionHandlers());

        for (const exceptionHandler of tryBlock.getExceptionHandlers()) {
          const predecessors = exceptionHandler
            .getBasicBlock()
            .getPredecessors();
          predecessors.clear();
          predecessors.add(basicBlock);
        }

        tryBlock.setType(BasicBlock.TYPE_DELETED);
        tryBlock = requireBlock(tryBlock.getSub1());
        const predecessors = tryBlock.getPredecessors();
        predecessors.clear();
        predecessors.add(basicBlock);
      }

      let toOffset = maxOffset;

      for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
        const handlerBlock = exceptionHandler.getBasicBlock();

        if (handlerBlock === end) {
          exceptionHandler.setBasicBlock(BasicBlock.END);
        } else {
          let offset =
            handlerBlock.getFromOffset() === maxOffset
              ? end.getFromOffset()
              : maxOffset;
          if (offset === 0) {
            offset = 0x7fffffff;
          }

          const last = this.updateBlock(handlerBlock, end, offset);
          if (toOffset < last.getToOffset()) {
            toOffset = last.getToOffset();
          }
        }
      }

      basicBlock.setSub1(tryBlock);
      basicBlock.setNext(end);
      end.getPredecessors().add(basicBlock);
      if (jsrTarget === null) {
        if (
          finallyBlock !== null &&
          this.checkEclipseFinallyPattern(basicBlock, finallyBlock, maxOffset)
        ) {
          basicBlock.setType(BasicBlock.TYPE_TRY_ECLIPSE);
        } else {
          basicBlock.setType(BasicBlock.TYPE_TRY);
        }
      } else {
        basicBlock.setType(BasicBlock.TYPE_TRY_JSR);
        this.removeJsrAndMergeSubTry(basicBlock);
      }
      basicBlock.setToOffset(toOffset);
    }

    return reduced;
  }

  protected static containsFinally(basicBlock: BasicBlock): boolean {
    for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
      if (exceptionHandler.getInternalThrowableName() === null) {
        return true;
      }
    }
    return false;
  }

  protected static checkEclipseFinallyPattern(
    basicBlock: BasicBlock,
    finallyBlock: BasicBlock,
    maxOffset: number,
  ): boolean {
    const nextOpcode = ByteCodeUtil.searchNextOpcode(basicBlock, maxOffset);

    if (nextOpcode === 0 || nextOpcode === 167 || nextOpcode === 200) {
      return true;
    }

    const next = requireBlock(basicBlock.getNext());
    if (
      !next.matchType(BasicBlock.GROUP_END) &&
      finallyBlock.getFromOffset() < next.getFromOffset()
    ) {
      const graph = requireGraph(finallyBlock.getControlFlowGraph());
      const toLineNumber = graph.getLineNumber(
        (finallyBlock.getToOffset() - 1) | 0,
      );
      const fromLineNumber = graph.getLineNumber(next.getFromOffset());

      if (fromLineNumber < toLineNumber) {
        return true;
      }
    }

    return false;
  }

  protected static searchJsrTarget(
    basicBlock: BasicBlock,
    jsrTargets: ReducerBitSet,
  ): BasicBlock | null {
    for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
      if (exceptionHandler.getInternalThrowableName() === null) {
        let handlerBlock = exceptionHandler.getBasicBlock();

        if (handlerBlock.getType() === BasicBlock.TYPE_STATEMENTS) {
          handlerBlock = requireBlock(handlerBlock.getNext());

          if (
            handlerBlock.getType() === BasicBlock.TYPE_JSR &&
            requireBlock(handlerBlock.getNext()).getType() ===
              BasicBlock.TYPE_THROW
          ) {
            const jsrTarget = requireBlock(handlerBlock.getBranch());
            jsrTargets.set(jsrTarget.getIndex());
            return jsrTarget;
          }
        }
      }
    }

    return null;
  }

  protected static searchEndBlock(
    basicBlock: BasicBlock,
    maxOffset: number,
  ): BasicBlock {
    let end: BasicBlock | null = null;
    let last = this.splitSequence(
      requireBlock(basicBlock.getNext()),
      maxOffset,
    );

    if (!last.matchType(BasicBlock.GROUP_END)) {
      const next = requireBlock(last.getNext());
      if (
        next.getFromOffset() >= maxOffset ||
        (!next.matchType(
          BasicBlock.TYPE_END |
            BasicBlock.TYPE_RETURN |
            BasicBlock.TYPE_SWITCH_BREAK |
            BasicBlock.TYPE_LOOP_START |
            BasicBlock.TYPE_LOOP_CONTINUE |
            BasicBlock.TYPE_LOOP_END,
        ) &&
          next.getToOffset() < basicBlock.getFromOffset())
      ) {
        return next;
      }
      end = next;
    }

    for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
      const handlerBlock = exceptionHandler.getBasicBlock();

      if (handlerBlock.getFromOffset() < maxOffset) {
        last = this.splitSequence(handlerBlock, maxOffset);

        if (!last.matchType(BasicBlock.GROUP_END)) {
          const next = requireBlock(last.getNext());
          if (
            next.getFromOffset() >= maxOffset ||
            (!next.matchType(
              BasicBlock.TYPE_END |
                BasicBlock.TYPE_RETURN |
                BasicBlock.TYPE_SWITCH_BREAK |
                BasicBlock.TYPE_LOOP_START |
                BasicBlock.TYPE_LOOP_CONTINUE |
                BasicBlock.TYPE_LOOP_END,
            ) &&
              next.getToOffset() < basicBlock.getFromOffset())
          ) {
            return next;
          }

          if (end === null) {
            end = next;
          } else if (end !== next) {
            end = BasicBlock.END;
          }
        }
      } else {
        const graph = requireGraph(handlerBlock.getControlFlowGraph());
        const lineNumber = graph.getLineNumber(handlerBlock.getFromOffset());
        const watchdog = new WatchDog();
        let next = requireBlock(handlerBlock.getNext());
        last = handlerBlock;

        while (
          last !== next &&
          last.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR) &&
          next.getPredecessors().size() === 1 &&
          lineNumber <= graph.getLineNumber(next.getFromOffset())
        ) {
          watchdog.check(next, requireBlock(next.getNext()));
          last = next;
          next = requireBlock(next.getNext());
        }

        if (!last.matchType(BasicBlock.GROUP_END)) {
          if (
            last !== next &&
            (next.getPredecessors().size() > 1 ||
              !next.matchType(BasicBlock.GROUP_END))
          ) {
            return next;
          }

          if (
            end !== next &&
            exceptionHandler.getInternalThrowableName() !== null
          ) {
            end = BasicBlock.END;
          }
        }
      }
    }

    if (
      end !== null &&
      end.matchType(
        BasicBlock.TYPE_SWITCH_BREAK |
          BasicBlock.TYPE_LOOP_START |
          BasicBlock.TYPE_LOOP_CONTINUE |
          BasicBlock.TYPE_LOOP_END,
      )
    ) {
      return end;
    }

    return BasicBlock.END;
  }

  protected static splitSequence(
    basicBlock: BasicBlock,
    maxOffset: number,
  ): BasicBlock {
    let current = basicBlock;
    let next = requireBlock(current.getNext());
    const watchdog = new WatchDog();

    while (
      next.getFromOffset() < maxOffset &&
      next.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)
    ) {
      watchdog.check(next, requireBlock(next.getNext()));
      current = next;
      next = requireBlock(next.getNext());
    }

    if (
      current.getToOffset() > maxOffset &&
      current.getType() === BasicBlock.TYPE_TRY
    ) {
      const exceptionHandlers = current.getExceptionHandlers();
      const handler = exceptionHandlers
        .get(exceptionHandlers.size() - 1)
        .getBasicBlock();
      const last = this.splitSequence(handler, maxOffset);

      next = requireBlock(last.getNext());
      last.setNext(BasicBlock.END);
      current.setToOffset(last.getToOffset());
      current.setNext(next);
      next.getPredecessors().remove(last);
      next.getPredecessors().add(current);
    }

    return current;
  }

  protected static updateBlock(
    basicBlock: BasicBlock,
    end: BasicBlock,
    maxOffset: number,
  ): BasicBlock {
    const watchdog = new WatchDog();
    let current = basicBlock;

    while (current.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)) {
      watchdog.check(current, requireBlock(current.getNext()));
      const next = requireBlock(current.getNext());

      if (next === end || next.getFromOffset() > maxOffset) {
        next.getPredecessors().remove(current);
        current.setNext(BasicBlock.END);
        break;
      }

      current = next;
    }

    return current;
  }

  protected static removeJsrAndMergeSubTry(
    basicBlock: BasicBlock,
  ): void {
    if (basicBlock.getExceptionHandlers().size() === 1) {
      const subTry = requireBlock(basicBlock.getSub1());

      if (
        subTry.matchType(
          BasicBlock.TYPE_TRY |
            BasicBlock.TYPE_TRY_JSR |
            BasicBlock.TYPE_TRY_ECLIPSE,
        )
      ) {
        for (const exceptionHandler of subTry.getExceptionHandlers()) {
          if (exceptionHandler.getInternalThrowableName() === null) {
            return;
          }
        }

        for (const exceptionHandler of subTry.getExceptionHandlers()) {
          const handlerBlock = exceptionHandler.getBasicBlock();
          basicBlock.addExceptionHandler(
            exceptionHandler.getInternalThrowableName(),
            handlerBlock,
          );
          handlerBlock.replace(subTry, basicBlock);
        }

        const subTryBody = requireBlock(subTry.getSub1());
        basicBlock.setSub1(subTryBody);
        subTryBody.replace(subTry, basicBlock);
      }
    }
  }

  protected static reduceJsr(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    jsrTargets: ReducerBitSet,
  ): boolean {
    const branch = requireBlock(basicBlock.getBranch());
    const nextReduced = this.reduceBlock(
      visited,
      requireBlock(basicBlock.getNext()),
      jsrTargets,
    );
    const branchReduced = this.reduceBlock(visited, branch, jsrTargets);
    let reduced = nextReduced && branchReduced;

    if (branch.getIndex() >= 0 && jsrTargets.get(branch.getIndex())) {
      const delta = (basicBlock.getToOffset() - basicBlock.getFromOffset()) | 0;

      if (delta > 3) {
        const opcode = ByteCodeUtil.getLastOpcode(basicBlock);

        if (opcode === 168) {
          basicBlock.setType(BasicBlock.TYPE_STATEMENTS);
          basicBlock.setToOffset((basicBlock.getToOffset() - 3) | 0);
          branch.getPredecessors().remove(basicBlock);
          return true;
        }
        if (delta > 5) {
          basicBlock.setType(BasicBlock.TYPE_STATEMENTS);
          basicBlock.setToOffset((basicBlock.getToOffset() - 5) | 0);
          branch.getPredecessors().remove(basicBlock);
          return true;
        }
      }

      basicBlock.setType(BasicBlock.TYPE_DELETED);
      branch.getPredecessors().remove(basicBlock);
      const next = requireBlock(basicBlock.getNext());
      const nextPredecessors = next.getPredecessors();
      nextPredecessors.remove(basicBlock);

      for (const predecessor of basicBlock.getPredecessors()) {
        predecessor.replace(basicBlock, next);
        nextPredecessors.add(predecessor);
      }

      return true;
    }

    if (branch.getPredecessors().size() > 1) {
      const next = requireBlock(basicBlock.getNext());
      const iterator = branch.getPredecessors().iterator();

      while (iterator.hasNext()) {
        const predecessor = iterator.next();

        if (
          predecessor !== basicBlock &&
          predecessor.getType() === BasicBlock.TYPE_JSR &&
          predecessor.getNext() === next
        ) {
          for (const predecessorPredecessor of predecessor.getPredecessors()) {
            predecessorPredecessor.replace(predecessor, basicBlock);
            basicBlock.getPredecessors().add(predecessorPredecessor);
          }
          next.getPredecessors().remove(predecessor);
          iterator.remove();
          reduced = true;
        }
      }
    }

    return reduced;
  }

  protected static visit(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    maxOffset: number,
    ends: BasicBlockSet,
  ): void {
    if (basicBlock.getFromOffset() >= maxOffset) {
      ends.add(basicBlock);
    } else if (
      basicBlock.getIndex() >= 0 &&
      !visited.get(basicBlock.getIndex())
    ) {
      visited.set(basicBlock.getIndex());

      switch (basicBlock.getType()) {
        case BasicBlock.TYPE_CONDITIONAL_BRANCH:
        case BasicBlock.TYPE_JSR:
        case BasicBlock.TYPE_CONDITION:
          this.visit(
            visited,
            requireBlock(basicBlock.getBranch()),
            maxOffset,
            ends,
          );
          this.visit(
            visited,
            requireBlock(basicBlock.getNext()),
            maxOffset,
            ends,
          );
          break;
        case BasicBlock.TYPE_START:
        case BasicBlock.TYPE_STATEMENTS:
        case BasicBlock.TYPE_GOTO:
        case BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR:
        case BasicBlock.TYPE_LOOP:
          this.visit(
            visited,
            requireBlock(basicBlock.getNext()),
            maxOffset,
            ends,
          );
          break;
        case BasicBlock.TYPE_TRY:
        case BasicBlock.TYPE_TRY_JSR:
        case BasicBlock.TYPE_TRY_ECLIPSE:
          this.visit(
            visited,
            requireBlock(basicBlock.getSub1()),
            maxOffset,
            ends,
          );
          for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
            this.visit(
              visited,
              exceptionHandler.getBasicBlock(),
              maxOffset,
              ends,
            );
          }
          this.visit(
            visited,
            requireBlock(basicBlock.getNext()),
            maxOffset,
            ends,
          );
          break;
        case BasicBlock.TYPE_TRY_DECLARATION:
          for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
            this.visit(
              visited,
              exceptionHandler.getBasicBlock(),
              maxOffset,
              ends,
            );
          }
          this.visit(
            visited,
            requireBlock(basicBlock.getNext()),
            maxOffset,
            ends,
          );
          break;
        case BasicBlock.TYPE_IF_ELSE:
        case BasicBlock.TYPE_TERNARY_OPERATOR:
          this.visit(
            visited,
            requireBlock(basicBlock.getSub2()),
            maxOffset,
            ends,
          );
          this.visit(
            visited,
            requireBlock(basicBlock.getSub1()),
            maxOffset,
            ends,
          );
          this.visit(
            visited,
            requireBlock(basicBlock.getNext()),
            maxOffset,
            ends,
          );
          break;
        case BasicBlock.TYPE_IF:
          this.visit(
            visited,
            requireBlock(basicBlock.getSub1()),
            maxOffset,
            ends,
          );
          this.visit(
            visited,
            requireBlock(basicBlock.getNext()),
            maxOffset,
            ends,
          );
          break;
        case BasicBlock.TYPE_CONDITION_OR:
        case BasicBlock.TYPE_CONDITION_AND:
          this.visit(
            visited,
            requireBlock(basicBlock.getSub1()),
            maxOffset,
            ends,
          );
          this.visit(
            visited,
            requireBlock(basicBlock.getSub2()),
            maxOffset,
            ends,
          );
          break;
        case BasicBlock.TYPE_SWITCH:
          this.visit(
            visited,
            requireBlock(basicBlock.getNext()),
            maxOffset,
            ends,
          );
          for (const switchCase of basicBlock.getSwitchCases()) {
            this.visit(visited, switchCase.getBasicBlock(), maxOffset, ends);
          }
          break;
        case BasicBlock.TYPE_SWITCH_DECLARATION:
          for (const switchCase of basicBlock.getSwitchCases()) {
            this.visit(visited, switchCase.getBasicBlock(), maxOffset, ends);
          }
          break;
      }
    }
  }

  protected static replaceLoopStartWithSwitchBreak(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
  ): void {
    if (
      !basicBlock.matchType(BasicBlock.GROUP_END) &&
      !visited.get(basicBlock.getIndex())
    ) {
      visited.set(basicBlock.getIndex());
      basicBlock.replace(BasicBlock.LOOP_START, BasicBlock.SWITCH_BREAK);

      switch (basicBlock.getType()) {
        case BasicBlock.TYPE_CONDITIONAL_BRANCH:
        case BasicBlock.TYPE_JSR:
        case BasicBlock.TYPE_CONDITION:
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getBranch()),
          );
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getNext()),
          );
          break;
        case BasicBlock.TYPE_START:
        case BasicBlock.TYPE_STATEMENTS:
        case BasicBlock.TYPE_GOTO:
        case BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR:
        case BasicBlock.TYPE_LOOP:
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getNext()),
          );
          break;
        case BasicBlock.TYPE_TRY:
        case BasicBlock.TYPE_TRY_JSR:
        case BasicBlock.TYPE_TRY_ECLIPSE:
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getSub1()),
          );
          for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
            this.replaceLoopStartWithSwitchBreak(
              visited,
              exceptionHandler.getBasicBlock(),
            );
          }
          break;
        case BasicBlock.TYPE_TRY_DECLARATION:
          for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
            this.replaceLoopStartWithSwitchBreak(
              visited,
              exceptionHandler.getBasicBlock(),
            );
          }
          break;
        case BasicBlock.TYPE_IF_ELSE:
        case BasicBlock.TYPE_TERNARY_OPERATOR:
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getSub2()),
          );
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getSub1()),
          );
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getNext()),
          );
          break;
        case BasicBlock.TYPE_IF:
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getSub1()),
          );
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getNext()),
          );
          break;
        case BasicBlock.TYPE_CONDITION_OR:
        case BasicBlock.TYPE_CONDITION_AND:
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getSub1()),
          );
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getSub2()),
          );
          break;
        case BasicBlock.TYPE_SWITCH:
          this.replaceLoopStartWithSwitchBreak(
            visited,
            requireBlock(basicBlock.getNext()),
          );
          for (const switchCase of basicBlock.getSwitchCases()) {
            this.replaceLoopStartWithSwitchBreak(
              visited,
              switchCase.getBasicBlock(),
            );
          }
          break;
        case BasicBlock.TYPE_SWITCH_DECLARATION:
          for (const switchCase of basicBlock.getSwitchCases()) {
            this.replaceLoopStartWithSwitchBreak(
              visited,
              switchCase.getBasicBlock(),
            );
          }
          break;
      }
    }
  }

  protected static reduceConditionalBranch(
    visited: ReducerBitSet,
    basicBlock: BasicBlock,
    jsrTargets: ReducerBitSet,
  ): boolean {
    while (this.aggregateConditionalBranches(basicBlock)) {
      // Repeat until the Java aggregation fixed point is reached.
    }

    const nextReduced = this.reduceBlock(
      visited,
      requireBlock(basicBlock.getNext()),
      jsrTargets,
    );
    const branchReduced = this.reduceBlock(
      visited,
      requireBlock(basicBlock.getBranch()),
      jsrTargets,
    );

    if (nextReduced && branchReduced) {
      return this.reduceConditionalBranchShape(basicBlock);
    }
    return false;
  }

  protected static reduceConditionalBranchShape(basicBlock: BasicBlock): boolean {
    let next = requireBlock(basicBlock.getNext());
    const branch = requireBlock(basicBlock.getBranch());
    const watchdog = new WatchDog();

    if (next === branch) {
      this.createIf(basicBlock, BasicBlock.END, BasicBlock.END, branch);
      return true;
    }

    if (
      next.matchType(BasicBlock.GROUP_END) &&
      next.getPredecessors().size() <= 1
    ) {
      this.createIf(basicBlock, next, next, branch);
      return true;
    }

    if (
      next.matchType(
        BasicBlock.GROUP_SINGLE_SUCCESSOR |
          BasicBlock.TYPE_RETURN |
          BasicBlock.TYPE_RETURN_VALUE |
          BasicBlock.TYPE_THROW,
      ) &&
      next.getPredecessors().size() === 1
    ) {
      let nextLast = next;
      let nextNext = requireBlock(next.getNext());
      const cfg = requireGraph(next.getControlFlowGraph());
      const lineNumber = cfg.getLineNumber(basicBlock.getFromOffset());
      let maxOffset = branch.getFromOffset();

      if (maxOffset === 0 || next.getFromOffset() > branch.getFromOffset()) {
        maxOffset = 0x7fffffff;
      }

      while (
        nextLast !== nextNext &&
        nextNext.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR) &&
        nextNext.getPredecessors().size() === 1 &&
        cfg.getLineNumber(nextNext.getFromOffset()) >= lineNumber &&
        nextNext.getFromOffset() < maxOffset
      ) {
        const successor = requireBlock(nextNext.getNext());
        watchdog.check(nextNext, successor);
        nextLast = nextNext;
        nextNext = successor;
      }

      if (nextNext === branch) {
        this.createIf(basicBlock, next, nextLast, branch);
        return true;
      }

      if (
        nextNext.matchType(BasicBlock.GROUP_END) &&
        nextNext.getFromOffset() < maxOffset
      ) {
        this.createIf(basicBlock, next, nextNext, branch);
        return true;
      }

      if (branch.matchType(BasicBlock.GROUP_END)) {
        if (
          nextNext.getFromOffset() < maxOffset &&
          nextNext.getPredecessors().size() === 1
        ) {
          this.createIf(basicBlock, next, nextNext, branch);
        } else {
          this.createIfElse(
            BasicBlock.TYPE_IF_ELSE,
            basicBlock,
            next,
            nextLast,
            branch,
            branch,
            nextNext,
          );
        }
        return true;
      }

      if (
        branch.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR) &&
        branch.getPredecessors().size() === 1
      ) {
        let branchLast = branch;
        let branchNext = requireBlock(branch.getNext());

        watchdog.clear();
        while (
          branchLast !== branchNext &&
          branchNext.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR) &&
          branchNext.getPredecessors().size() === 1 &&
          cfg.getLineNumber(branchNext.getFromOffset()) >= lineNumber
        ) {
          const successor = requireBlock(branchNext.getNext());
          watchdog.check(branchNext, successor);
          branchLast = branchNext;
          branchNext = successor;
        }

        if (nextNext === branchNext) {
          const type = nextLast.matchType(
            BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR |
              BasicBlock.TYPE_TERNARY_OPERATOR,
          )
            ? BasicBlock.TYPE_TERNARY_OPERATOR
            : BasicBlock.TYPE_IF_ELSE;
          this.createIfElse(
            type,
            basicBlock,
            next,
            nextLast,
            branch,
            branchLast,
            nextNext,
          );
          return true;
        }

        if (
          nextNext.getFromOffset() < branch.getFromOffset() &&
          nextNext.getPredecessors().size() === 1
        ) {
          this.createIf(basicBlock, next, nextNext, branch);
          return true;
        }
        if (
          nextNext.getFromOffset() > branch.getFromOffset() &&
          branchNext.matchType(BasicBlock.GROUP_END)
        ) {
          this.createIfElse(
            BasicBlock.TYPE_IF_ELSE,
            basicBlock,
            next,
            nextLast,
            branch,
            branchNext,
            nextNext,
          );
          return true;
        }
      }
    }

    if (
      branch.matchType(
        BasicBlock.GROUP_SINGLE_SUCCESSOR |
          BasicBlock.TYPE_RETURN |
          BasicBlock.TYPE_RETURN_VALUE |
          BasicBlock.TYPE_THROW,
      ) &&
      branch.getPredecessors().size() === 1
    ) {
      let branchLast = branch;
      let branchNext = requireBlock(branch.getNext());

      watchdog.clear();
      while (
        branchLast !== branchNext &&
        branchNext.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR) &&
        branchNext.getPredecessors().size() === 1
      ) {
        const successor = requireBlock(branchNext.getNext());
        watchdog.check(branchNext, successor);
        branchLast = branchNext;
        branchNext = successor;
      }

      if (branchNext === next) {
        basicBlock.inverseCondition();
        this.createIf(basicBlock, branch, branchLast, next);
        return true;
      }

      if (
        branchNext.matchType(BasicBlock.GROUP_END) &&
        branchNext.getPredecessors().size() <= 1
      ) {
        basicBlock.inverseCondition();
        this.createIf(basicBlock, branch, branchNext, next);
        return true;
      }
    }

    if (
      next.matchType(
        BasicBlock.TYPE_RETURN |
          BasicBlock.TYPE_RETURN_VALUE |
          BasicBlock.TYPE_THROW,
      )
    ) {
      next = this.cloneTerminal(basicBlock, next);
      this.createIf(basicBlock, next, next, branch);
      return true;
    }

    if (next.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)) {
      let nextLast = next;
      let nextNext = requireBlock(next.getNext());

      watchdog.clear();
      while (
        nextLast !== nextNext &&
        nextNext.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR) &&
        nextNext.getPredecessors().size() === 1
      ) {
        const successor = requireBlock(nextNext.getNext());
        watchdog.check(nextNext, successor);
        nextLast = nextNext;
        nextNext = successor;
      }

      if (
        nextNext.matchType(
          BasicBlock.TYPE_RETURN |
            BasicBlock.TYPE_RETURN_VALUE |
            BasicBlock.TYPE_THROW,
        )
      ) {
        this.createIf(basicBlock, next, nextNext, branch);
        return true;
      }
    }

    return false;
  }

  private static isSentinel(basicBlock: BasicBlock): boolean {
    return (
      basicBlock === BasicBlock.SWITCH_BREAK ||
      basicBlock === BasicBlock.LOOP_START ||
      basicBlock === BasicBlock.LOOP_CONTINUE ||
      basicBlock === BasicBlock.LOOP_END ||
      basicBlock === BasicBlock.END ||
      basicBlock === BasicBlock.RETURN
    );
  }

  protected static createIf(
    basicBlock: BasicBlock,
    sub: BasicBlock,
    last: BasicBlock,
    next: BasicBlock,
  ): void {
    const condition = requireGraph(
      basicBlock.getControlFlowGraph(),
    ).newBasicBlock(basicBlock);

    condition.setNext(BasicBlock.END);
    condition.setBranch(BasicBlock.END);

    let toOffset = last.getToOffset();
    if (toOffset === 0) {
      toOffset = basicBlock.getToOffset();
    }

    if (!this.isSentinel(last)) {
      last.setNext(BasicBlock.END);
    }
    next.getPredecessors().remove(last);
    basicBlock.setType(BasicBlock.TYPE_IF);
    basicBlock.setToOffset(toOffset);
    basicBlock.setCondition(condition);
    basicBlock.setSub1(sub);
    basicBlock.setSub2(null);
    basicBlock.setNext(next);
  }

  protected static createIfElse(
    type: number,
    basicBlock: BasicBlock,
    sub1: BasicBlock,
    last1: BasicBlock,
    sub2: BasicBlock,
    last2: BasicBlock,
    next: BasicBlock,
  ): void {
    const condition = requireGraph(
      basicBlock.getControlFlowGraph(),
    ).newBasicBlock(basicBlock);

    condition.setNext(BasicBlock.END);
    condition.setBranch(BasicBlock.END);

    let toOffset = last2.getToOffset();
    if (toOffset === 0) {
      toOffset = last1.getToOffset();
      if (toOffset === 0) {
        toOffset = basicBlock.getToOffset();
      }
    }

    last1.setNext(BasicBlock.END);
    next.getPredecessors().remove(last1);
    last2.setNext(BasicBlock.END);
    next.getPredecessors().remove(last2);
    next.getPredecessors().add(basicBlock);
    basicBlock.setType(type);
    basicBlock.setToOffset(toOffset);
    basicBlock.setCondition(condition);
    basicBlock.setSub1(sub1);
    basicBlock.setSub2(sub2);
    basicBlock.setNext(next);
  }

  protected static aggregateConditionalBranches(basicBlock: BasicBlock): boolean {
    let change = false;
    const next = requireBlock(basicBlock.getNext());
    const branch = requireBlock(basicBlock.getBranch());

    if (
      next.getType() === BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR &&
      next.getPredecessors().size() === 1
    ) {
      const nextNext = requireBlock(next.getNext());

      if (
        nextNext.matchType(
          BasicBlock.TYPE_CONDITIONAL_BRANCH | BasicBlock.TYPE_CONDITION,
        )
      ) {
        if (
          branch.matchType(
            BasicBlock.TYPE_STATEMENTS |
              BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR,
          ) &&
          nextNext === branch.getNext() &&
          branch.getPredecessors().size() === 1 &&
          nextNext.getPredecessors().size() === 2
        ) {
          if (ByteCodeUtil.getMinDepth(nextNext) === -1) {
            this.updateConditionTernaryOperator(basicBlock, nextNext);
            return true;
          }

          const nextNextNext = requireBlock(nextNext.getNext());
          const nextNextBranch = requireBlock(nextNext.getBranch());

          if (
            nextNextNext.getType() ===
              BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR &&
            nextNextNext.getPredecessors().size() === 1
          ) {
            const nextNextNextNext = requireBlock(nextNextNext.getNext());

            if (
              nextNextNextNext.matchType(
                BasicBlock.TYPE_CONDITIONAL_BRANCH |
                  BasicBlock.TYPE_CONDITION,
              ) &&
              nextNextBranch.matchType(
                BasicBlock.TYPE_STATEMENTS |
                  BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR,
              ) &&
              nextNextNextNext === nextNextBranch.getNext() &&
              nextNextBranch.getPredecessors().size() === 1 &&
              nextNextNextNext.getPredecessors().size() === 2 &&
              ByteCodeUtil.getMinDepth(nextNextNextNext) === -2
            ) {
              this.updateCondition(
                basicBlock,
                nextNext,
                nextNextNextNext,
              );
              return true;
            }
          }
        }

        if (
          nextNext.getNext() === branch &&
          this.checkJdk118TernaryOperatorPattern(next, nextNext, 153)
        ) {
          this.convertConditionalBranchToGotoInTernaryOperator(
            basicBlock,
            next,
            nextNext,
          );
          return true;
        }
        if (
          nextNext.getBranch() === branch &&
          this.checkJdk118TernaryOperatorPattern(next, nextNext, 154)
        ) {
          this.convertConditionalBranchToGotoInTernaryOperator(
            basicBlock,
            next,
            nextNext,
          );
          return true;
        }
        if (nextNext.getPredecessors().size() === 1) {
          this.convertGotoInTernaryOperatorToCondition(next, nextNext);
          return true;
        }
      }
    }

    if (
      next.matchType(
        BasicBlock.TYPE_CONDITIONAL_BRANCH | BasicBlock.GROUP_CONDITION,
      )
    ) {
      const lineNumber1 = basicBlock.getLastLineNumber();
      const lineNumber2 = next.getFirstLineNumber();

      if (((lineNumber2 - lineNumber1) | 0) <= 1) {
        change = this.aggregateConditionalBranches(next);

        if (
          next.matchType(
            BasicBlock.TYPE_CONDITIONAL_BRANCH | BasicBlock.GROUP_CONDITION,
          ) &&
          next.getPredecessors().size() === 1
        ) {
          if (next.getNext() === branch) {
            this.updateConditionalBranches(
              basicBlock,
              this.createLeftCondition(basicBlock),
              BasicBlock.TYPE_CONDITION_OR,
              next,
            );
            return true;
          }
          if (next.getBranch() === branch) {
            this.updateConditionalBranches(
              basicBlock,
              this.createLeftInverseCondition(basicBlock),
              BasicBlock.TYPE_CONDITION_AND,
              next,
            );
            return true;
          }
          if (
            branch.matchType(
              BasicBlock.TYPE_CONDITIONAL_BRANCH | BasicBlock.GROUP_CONDITION,
            )
          ) {
            change = this.aggregateConditionalBranches(branch);

            if (
              branch.matchType(
                BasicBlock.TYPE_CONDITIONAL_BRANCH |
                  BasicBlock.GROUP_CONDITION,
              )
            ) {
              if (
                next.getNext() === branch.getNext() &&
                next.getBranch() === branch.getBranch()
              ) {
                this.updateConditionTernaryOperator2(basicBlock);
                return true;
              }
              if (
                next.getBranch() === branch.getNext() &&
                next.getNext() === branch.getBranch()
              ) {
                this.updateConditionTernaryOperator2(basicBlock);
                branch.inverseCondition();
                return true;
              }
            }
          }
        }
      }
    }

    if (
      branch.matchType(
        BasicBlock.TYPE_CONDITIONAL_BRANCH | BasicBlock.GROUP_CONDITION,
      )
    ) {
      const lineNumber1 = basicBlock.getLastLineNumber();
      const lineNumber2 = branch.getFirstLineNumber();

      if (((lineNumber2 - lineNumber1) | 0) <= 1) {
        change = this.aggregateConditionalBranches(branch);

        if (
          branch.matchType(
            BasicBlock.TYPE_CONDITIONAL_BRANCH | BasicBlock.GROUP_CONDITION,
          ) &&
          branch.getPredecessors().size() === 1
        ) {
          if (branch.getBranch() === next) {
            this.updateConditionalBranches(
              basicBlock,
              this.createLeftCondition(basicBlock),
              BasicBlock.TYPE_CONDITION_AND,
              branch,
            );
            return true;
          }
          if (branch.getNext() === next) {
            this.updateConditionalBranches(
              basicBlock,
              this.createLeftInverseCondition(basicBlock),
              BasicBlock.TYPE_CONDITION_OR,
              branch,
            );
            return true;
          }
        }
      }
    }

    if (basicBlock.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
      basicBlock.setType(BasicBlock.TYPE_CONDITION);
      return true;
    }

    return change;
  }

  protected static createLeftCondition(basicBlock: BasicBlock): BasicBlock {
    const cfg = requireGraph(basicBlock.getControlFlowGraph());
    if (basicBlock.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
      return cfg.newBasicBlock(
        BasicBlock.TYPE_CONDITION,
        basicBlock.getFromOffset(),
        basicBlock.getToOffset(),
        false,
      );
    }

    const left = cfg.newBasicBlock(basicBlock);
    left.inverseCondition();
    return left;
  }

  protected static createLeftInverseCondition(
    basicBlock: BasicBlock,
  ): BasicBlock {
    const cfg = requireGraph(basicBlock.getControlFlowGraph());
    if (basicBlock.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
      return cfg.newBasicBlock(
        BasicBlock.TYPE_CONDITION,
        basicBlock.getFromOffset(),
        basicBlock.getToOffset(),
      );
    }
    return cfg.newBasicBlock(basicBlock);
  }

  protected static updateConditionalBranches(
    basicBlock: BasicBlock,
    leftBasicBlock: BasicBlock,
    operator: number,
    subBasicBlock: BasicBlock,
  ): void {
    const next = requireBlock(subBasicBlock.getNext());
    const branch = requireBlock(subBasicBlock.getBranch());

    basicBlock.setType(operator);
    basicBlock.setToOffset(subBasicBlock.getToOffset());
    basicBlock.setNext(next);
    basicBlock.setBranch(branch);
    basicBlock.setCondition(BasicBlock.END);
    basicBlock.setSub1(leftBasicBlock);
    basicBlock.setSub2(subBasicBlock);

    next.replace(subBasicBlock, basicBlock);
    branch.replace(subBasicBlock, basicBlock);
  }

  protected static updateConditionTernaryOperator(
    basicBlock: BasicBlock,
    nextNext: BasicBlock,
  ): void {
    const fromOffset = nextNext.getFromOffset();
    const toOffset = nextNext.getToOffset();
    const next = requireBlock(nextNext.getNext());
    const branch = requireBlock(nextNext.getBranch());

    if (basicBlock.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
      basicBlock.setType(BasicBlock.TYPE_CONDITION);
    }
    if (
      nextNext.getType() === BasicBlock.TYPE_CONDITION &&
      !nextNext.mustInverseCondition()
    ) {
      basicBlock.inverseCondition();
    }

    const condition = nextNext;
    condition.setType(basicBlock.getType());
    condition.setFromOffset(basicBlock.getFromOffset());
    condition.setToOffset(basicBlock.getToOffset());
    condition.setNext(BasicBlock.END);
    condition.setBranch(BasicBlock.END);
    condition.setCondition(basicBlock.getCondition());
    condition.setSub1(basicBlock.getSub1());
    condition.setSub2(basicBlock.getSub2());
    condition.getPredecessors().clear();

    const sub1 = requireBlock(basicBlock.getNext());
    const sub2 = requireBlock(basicBlock.getBranch());
    basicBlock.setType(BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR);
    basicBlock.setFromOffset(fromOffset);
    basicBlock.setToOffset(toOffset);
    basicBlock.setCondition(condition);
    basicBlock.setSub1(sub1);
    basicBlock.setSub2(sub2);
    basicBlock.setNext(next);
    basicBlock.setBranch(branch);
    sub1.setNext(BasicBlock.END);
    sub2.setNext(BasicBlock.END);

    next.replace(nextNext, basicBlock);
    branch.replace(nextNext, basicBlock);
    sub1.getPredecessors().clear();
    sub2.getPredecessors().clear();
  }

  protected static updateCondition(
    basicBlock: BasicBlock,
    nextNext: BasicBlock,
    nextNextNextNext: BasicBlock,
  ): void {
    const fromOffset = nextNextNextNext.getFromOffset();
    const toOffset = nextNextNextNext.getToOffset();
    const next = requireBlock(nextNextNextNext.getNext());
    const branch = requireBlock(nextNextNextNext.getBranch());
    const cfg = requireGraph(basicBlock.getControlFlowGraph());

    let condition = cfg.newBasicBlock(basicBlock);
    condition.setType(BasicBlock.TYPE_CONDITION);

    const basicNext = requireBlock(basicBlock.getNext());
    const basicBranch = requireBlock(basicBlock.getBranch());
    basicNext.setNext(BasicBlock.END);
    basicNext.getPredecessors().clear();
    basicBranch.setNext(BasicBlock.END);
    basicBranch.getPredecessors().clear();

    nextNextNextNext.setType(BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR);
    nextNextNextNext.setFromOffset(condition.getToOffset());
    nextNextNextNext.setToOffset(condition.getToOffset());
    nextNextNextNext.setCondition(condition);
    nextNextNextNext.setSub1(basicNext);
    nextNextNextNext.setSub2(basicBranch);
    nextNextNextNext.setNext(BasicBlock.END);
    nextNextNextNext.setBranch(BasicBlock.END);
    condition.setNext(BasicBlock.END);
    condition.setBranch(BasicBlock.END);

    const nextNextCfg = requireGraph(nextNext.getControlFlowGraph());
    condition = nextNextCfg.newBasicBlock(nextNext);
    condition.setType(BasicBlock.TYPE_CONDITION);

    const nextNextSub1 = requireBlock(nextNext.getNext());
    const nextNextSub2 = requireBlock(nextNext.getBranch());
    nextNextSub1.setNext(BasicBlock.END);
    nextNextSub1.getPredecessors().clear();
    nextNextSub2.setNext(BasicBlock.END);
    nextNextSub2.getPredecessors().clear();

    nextNext.setType(BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR);
    nextNext.setFromOffset(condition.getToOffset());
    nextNext.setToOffset(condition.getToOffset());
    nextNext.setCondition(condition);
    nextNext.setSub1(nextNextSub1);
    nextNext.setSub2(nextNextSub2);
    nextNext.setNext(BasicBlock.END);
    nextNext.setBranch(BasicBlock.END);
    condition.setNext(BasicBlock.END);
    condition.setBranch(BasicBlock.END);

    basicBlock.setType(BasicBlock.TYPE_CONDITION);
    basicBlock.setFromOffset(fromOffset);
    basicBlock.setToOffset(toOffset);
    basicBlock.setSub1(nextNextNextNext);
    basicBlock.setSub2(nextNext);
    basicBlock.setNext(next);
    basicBlock.setBranch(branch);

    next.replace(nextNextNextNext, basicBlock);
    branch.replace(nextNextNextNext, basicBlock);
  }

  protected static updateConditionTernaryOperator2(
    basicBlock: BasicBlock,
  ): void {
    const next = requireBlock(basicBlock.getNext());
    const branch = requireBlock(basicBlock.getBranch());
    const cfg = requireGraph(basicBlock.getControlFlowGraph());
    const condition = cfg.newBasicBlock(
      BasicBlock.TYPE_CONDITION,
      basicBlock.getFromOffset(),
      basicBlock.getToOffset(),
    );

    condition.setNext(BasicBlock.END);
    condition.setBranch(BasicBlock.END);

    const outcomeNext = requireBlock(next.getNext());
    const outcomeBranch = requireBlock(next.getBranch());
    basicBlock.setType(BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR);
    basicBlock.setToOffset(basicBlock.getFromOffset());
    basicBlock.setCondition(condition);
    basicBlock.setSub1(next);
    basicBlock.setSub2(branch);
    basicBlock.setNext(outcomeNext);
    basicBlock.setBranch(outcomeBranch);

    outcomeNext.replace(next, basicBlock);
    outcomeBranch.replace(next, basicBlock);
    requireBlock(branch.getNext()).replace(branch, basicBlock);
    requireBlock(branch.getBranch()).replace(branch, basicBlock);

    next.getPredecessors().clear();
    branch.getPredecessors().clear();
  }

  protected static convertGotoInTernaryOperatorToCondition(
    basicBlock: BasicBlock,
    next: BasicBlock,
  ): void {
    const nextBlock = requireBlock(next.getNext());
    const branchBlock = requireBlock(next.getBranch());
    basicBlock.setType(BasicBlock.TYPE_CONDITION);
    basicBlock.setNext(nextBlock);
    basicBlock.setBranch(branchBlock);

    nextBlock.replace(next, basicBlock);
    branchBlock.replace(next, basicBlock);
    next.setType(BasicBlock.TYPE_DELETED);
  }

  protected static convertConditionalBranchToGotoInTernaryOperator(
    basicBlock: BasicBlock,
    next: BasicBlock,
    nextNext: BasicBlock,
  ): void {
    basicBlock.setType(BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR);
    basicBlock.setNext(nextNext);
    requireBlock(basicBlock.getBranch()).getPredecessors().remove(basicBlock);
    basicBlock.setBranch(BasicBlock.END);
    basicBlock.setInverseCondition(false);

    nextNext.replace(next, basicBlock);
    next.setType(BasicBlock.TYPE_DELETED);
  }

  protected static checkJdk118TernaryOperatorPattern(
    next: BasicBlock,
    nextNext: BasicBlock,
    ifByteCode: number,
  ): boolean {
    if (((nextNext.getToOffset() - nextNext.getFromOffset()) | 0) === 3) {
      const cfg = requireGraph(next.getControlFlowGraph());
      const method = cfg.getMethod();
      if (method === null) {
        throw javaError("NullPointerException");
      }
      const attributeCode = method.getAttribute<AttributeCode>("Code");
      if (attributeCode === null) {
        throw javaError("NullPointerException");
      }
      const code = attributeCode.getCode();
      if (code === null) {
        throw javaError("NullPointerException");
      }
      const nextFromOffset = next.getFromOffset();
      const nextNextFromOffset = nextNext.getFromOffset();
      return (
        readCodeByte(code, nextFromOffset) === 3 &&
        (readCodeByte(code, (nextFromOffset + 1) | 0) === 167 ||
          readCodeByte(code, (nextFromOffset + 1) | 0) === 200) &&
        readCodeByte(code, nextNextFromOffset) === (ifByteCode & 255) &&
        ((nextNextFromOffset + 3) | 0) === nextNext.getToOffset()
      );
    }
    return false;
  }

  protected static cloneTerminal(
    basicBlock: BasicBlock,
    next: BasicBlock,
  ): BasicBlock {
    const clone = requireGraph(next.getControlFlowGraph()).newBasicBlock(
      next.getType(),
      next.getFromOffset(),
      next.getToOffset(),
    );
    clone.setNext(BasicBlock.END);
    clone.getPredecessors().add(basicBlock);
    next.getPredecessors().remove(basicBlock);
    basicBlock.setNext(clone);
    return clone;
  }
}
