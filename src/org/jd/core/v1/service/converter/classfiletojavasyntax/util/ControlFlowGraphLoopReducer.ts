/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import {
  BasicBlock,
  BasicBlockSet,
} from "../model/cfg/BasicBlock.ts";
import type { ControlFlowGraph } from "../model/cfg/ControlFlowGraph.ts";
import { Loop } from "../model/cfg/Loop.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import { ByteCodeUtil } from "./ByteCodeUtil.ts";
import { JavaBitSet } from "./JavaBitSet.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function createBasicBlockSet(_initialCapacity?: number): BasicBlockSet {
  return new BasicBlockSet();
}

function copyBasicBlockSet(source: BasicBlockSet): BasicBlockSet {
  return new BasicBlockSet(source);
}

/** Java-shaped operations exposed by CFG loop-reducer bit sets. */
export interface DominatorBitSet {
  get(index: number): boolean;
  set(index: number): void;
  clear(): void;
  clear(index: number): void;
  flip(fromIndex: number, toIndex: number): void;
  and(other: DominatorBitSet): void;
  or(other: DominatorBitSet): void;
  clone(): DominatorBitSet;
  equals(other: unknown): boolean;
  cardinality(): number;
  length(): number;
}

function arrayIndexError(index: number, length: number): Error {
  return javaError(
    "ArrayIndexOutOfBoundsException",
    `Index ${index} out of bounds for length ${length}`,
  );
}

function setArrayValue<T>(values: Array<T | null>, index: number, value: T): void {
  const normalized = index | 0;
  if (normalized < 0 || normalized >= values.length) {
    throw arrayIndexError(normalized, values.length);
  }
  values[normalized] = value;
}

function getArrayValue<T>(values: readonly (T | null)[], index: number): T {
  const normalized = index | 0;
  if (normalized < 0 || normalized >= values.length) {
    throw arrayIndexError(normalized, values.length);
  }
  const value = values[normalized];
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function requireBlock(block: BasicBlock | null): BasicBlock {
  if (block === null) {
    throw javaError("NullPointerException");
  }
  return block;
}

function sortLoopsBySize(loops: DefaultList<Loop>): void {
  const sorted = Array.from(loops);
  sorted.sort((left, right) => {
    const leftMembers = left.getMembers();
    const rightMembers = right.getMembers();
    if (leftMembers === null || rightMembers === null) {
      throw javaError("NullPointerException");
    }
    return (leftMembers.size() - rightMembers.size()) | 0;
  });
  loops.clear();
  loops.addAll(sorted);
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.ControlFlowGraphLoopReducer. */
export class ControlFlowGraphLoopReducer {
  public static buildDominatorIndexes(
    cfg: ControlFlowGraph,
  ): DominatorBitSet[] {
    if (cfg === null) {
      throw javaError("NullPointerException");
    }

    const list = cfg.getBasicBlocks();
    const length = list.size();
    const dominators: Array<JavaBitSet | null> = Array.from(
      { length },
      () => null,
    );

    let initial = new JavaBitSet(length);
    initial.set(0);
    setArrayValue(dominators, 0, initial);

    for (let index = 0; index < length; index++) {
      initial = new JavaBitSet(length);
      initial.flip(0, length);
      setArrayValue(dominators, index, initial);
    }

    initial = getArrayValue(dominators, 0);
    initial.clear();
    initial.set(0);

    let change: boolean;

    do {
      change = false;

      for (const basicBlock of list) {
        if (basicBlock === null) {
          throw javaError("NullPointerException");
        }
        const index = basicBlock.getIndex();
        const dominatorIndexes = getArrayValue(dominators, index);
        initial = dominatorIndexes.clone();

        for (const predecessor of basicBlock.getPredecessors()) {
          if (predecessor === null) {
            throw javaError("NullPointerException");
          }
          dominatorIndexes.and(
            getArrayValue(dominators, predecessor.getIndex()),
          );
        }

        dominatorIndexes.set(index);
        if (!initial.equals(dominatorIndexes)) {
          change = true;
        }
      }
    } while (change);

    return dominators as JavaBitSet[];
  }

  public static identifyNaturalLoops(
    cfg: ControlFlowGraph,
    dominators: DominatorBitSet[],
  ): DefaultList<Loop> {
    if (cfg === null || dominators === null) {
      throw javaError("NullPointerException");
    }

    const list = cfg.getBasicBlocks();
    const length = list.size();
    const memberIndexesByStart: Array<JavaBitSet | null> = Array.from(
      { length },
      () => null,
    );

    for (let index = 0; index < length; index++) {
      const current = list.get(index);
      const dominatorIndexes = getArrayValue(dominators, index);

      switch (current.getType()) {
        case BasicBlock.TYPE_CONDITIONAL_BRANCH: {
          const branch = requireBlock(current.getBranch());
          const branchIndex = branch.getIndex();
          if (branchIndex >= 0 && dominatorIndexes.get(branchIndex)) {
            setArrayValue(
              memberIndexesByStart,
              branchIndex,
              this.searchLoopMemberIndexes(
                length,
                memberIndexesByStart[branchIndex] ?? null,
                current,
                branch,
              ),
            );
          }
          const next = requireBlock(current.getNext());
          const nextIndex = next.getIndex();
          if (nextIndex >= 0 && dominatorIndexes.get(nextIndex)) {
            setArrayValue(
              memberIndexesByStart,
              nextIndex,
              this.searchLoopMemberIndexes(
                length,
                memberIndexesByStart[nextIndex] ?? null,
                current,
                next,
              ),
            );
          }
          break;
        }
        case BasicBlock.TYPE_STATEMENTS:
        case BasicBlock.TYPE_GOTO: {
          const next = requireBlock(current.getNext());
          const nextIndex = next.getIndex();
          if (nextIndex >= 0 && dominatorIndexes.get(nextIndex)) {
            setArrayValue(
              memberIndexesByStart,
              nextIndex,
              this.searchLoopMemberIndexes(
                length,
                memberIndexesByStart[nextIndex] ?? null,
                current,
                next,
              ),
            );
          }
          break;
        }
        case BasicBlock.TYPE_SWITCH_DECLARATION:
          for (const switchCase of current.getSwitchCases()) {
            const target = switchCase.getBasicBlock();
            const targetIndex = target.getIndex();
            if (targetIndex >= 0 && dominatorIndexes.get(targetIndex)) {
              setArrayValue(
                memberIndexesByStart,
                targetIndex,
                this.searchLoopMemberIndexes(
                  length,
                  memberIndexesByStart[targetIndex] ?? null,
                  current,
                  target,
                ),
              );
            }
          }
          break;
      }
    }

    for (let index = 0; index < length; index++) {
      const memberIndexes = memberIndexesByStart[index] ?? null;
      if (memberIndexes === null) {
        continue;
      }

      let maxOffset = -1;
      for (let memberIndex = 0; memberIndex < length; memberIndex++) {
        if (memberIndexes.get(memberIndex)) {
          const offset = list.get(memberIndex).getFromOffset();
          if (maxOffset < offset) {
            maxOffset = offset;
          }
        }
      }

      const start = list.get(index);
      const startDominatorIndexes = getArrayValue(dominators, index);
      if (
        start.getType() === BasicBlock.TYPE_TRY_DECLARATION &&
        maxOffset !== start.getFromOffset() &&
        maxOffset <
          start
            .getExceptionHandlers()
            .getFirst()
            .getBasicBlock()
            .getFromOffset()
      ) {
        const newStart = requireBlock(start.getNext());
        const newStartPredecessors = newStart.getPredecessors();
        const iterator = start.getPredecessors().iterator();

        while (iterator.hasNext()) {
          const predecessor = iterator.next();
          if (!startDominatorIndexes.get(predecessor.getIndex())) {
            iterator.remove();
            predecessor.replace(start, newStart);
            newStartPredecessors.add(predecessor);
          }
        }

        memberIndexes.clear(start.getIndex());
        setArrayValue(memberIndexesByStart, newStart.getIndex(), memberIndexes);
        memberIndexesByStart[index] = null;
      }
    }

    const loops = new DefaultList<Loop>();

    for (let index = 0; index < length; index++) {
      const memberIndexes = memberIndexesByStart[index] ?? null;
      if (memberIndexes === null) {
        continue;
      }

      const start = list.get(index);
      const startDominatorIndexes = getArrayValue(dominators, index);
      const searchZoneIndexes = new JavaBitSet(length);
      searchZoneIndexes.or(startDominatorIndexes);
      searchZoneIndexes.flip(0, length);
      searchZoneIndexes.set(start.getIndex());

      if (start.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
        const next = requireBlock(start.getNext());
        const branch = requireBlock(start.getBranch());
        if (
          next !== start &&
          branch !== start &&
          memberIndexes.get(next.getIndex()) &&
          memberIndexes.get(branch.getIndex())
        ) {
          const nextIndexes = new JavaBitSet(length);
          const branchIndexes = new JavaBitSet(length);

          this.recursiveForwardSearchToTarget(
            nextIndexes,
            memberIndexes,
            next,
            start,
          );
          this.recursiveForwardSearchToTarget(
            branchIndexes,
            memberIndexes,
            branch,
            start,
          );

          const commonMemberIndexes = nextIndexes.clone();
          commonMemberIndexes.and(branchIndexes);
          const onlyLoopHeaderIndex = new JavaBitSet(length);
          onlyLoopHeaderIndex.set(index);

          if (commonMemberIndexes.equals(onlyLoopHeaderIndex)) {
            loops.add(
              this.makeLoop(
                list,
                start,
                searchZoneIndexes,
                memberIndexes,
              ),
            );

            branchIndexes.flip(0, length);
            searchZoneIndexes.and(branchIndexes);
            searchZoneIndexes.set(start.getIndex());

            loops.add(
              this.makeLoop(list, start, searchZoneIndexes, nextIndexes),
            );
          } else {
            loops.add(
              this.makeLoop(
                list,
                start,
                searchZoneIndexes,
                memberIndexes,
              ),
            );
          }
        } else {
          loops.add(
            this.makeLoop(list, start, searchZoneIndexes, memberIndexes),
          );
        }
      } else {
        loops.add(
          this.makeLoop(list, start, searchZoneIndexes, memberIndexes),
        );
      }
    }

    sortLoopsBySize(loops);
    return loops;
  }

  protected static searchLoopMemberIndexes(
    length: number,
    memberIndexes: JavaBitSet | null,
    current: BasicBlock,
    start: BasicBlock,
  ): JavaBitSet {
    const visited = new JavaBitSet(length);
    this.recursiveBackwardSearchLoopMemberIndexes(visited, current, start);

    if (memberIndexes === null) {
      return visited;
    }
    memberIndexes.or(visited);
    return memberIndexes;
  }

  protected static recursiveBackwardSearchLoopMemberIndexes(
    visited: JavaBitSet,
    current: BasicBlock,
    start: BasicBlock,
  ): void {
    if (!visited.get(current.getIndex())) {
      visited.set(current.getIndex());
      if (current !== start) {
        for (const predecessor of current.getPredecessors()) {
          this.recursiveBackwardSearchLoopMemberIndexes(
            visited,
            predecessor,
            start,
          );
        }
      }
    }
  }

  protected static makeLoop(
    list: DefaultList<BasicBlock>,
    start: BasicBlock,
    searchZoneIndexes: JavaBitSet,
    memberIndexes: JavaBitSet,
  ): Loop {
    const length = list.size();
    let maxOffset = -1;

    for (let index = 0; index < length; index++) {
      if (memberIndexes.get(index)) {
        const offset = this.checkMaxOffset(list.get(index));
        if (maxOffset < offset) {
          maxOffset = offset;
        }
      }
    }

    memberIndexes.clear();
    this.recursiveForwardSearchToOffset(
      memberIndexes,
      searchZoneIndexes,
      start,
      maxOffset,
    );

    const members = createBasicBlockSet(memberIndexes.cardinality());
    for (let index = 0; index < length; index++) {
      if (memberIndexes.get(index)) {
        members.add(list.get(index));
      }
    }

    let end = BasicBlock.END;
    if (start.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
      const branch = requireBlock(start.getBranch());
      if (!memberIndexes.get(branch.getIndex())) {
        end = branch;
      } else {
        const next = requireBlock(start.getNext());
        if (!memberIndexes.get(next.getIndex())) {
          end = next;
        }
      }
    }

    if (end === BasicBlock.END) {
      end = this.searchEndBasicBlock(memberIndexes, maxOffset, members);

      if (
        !end.matchType(
          BasicBlock.TYPE_END |
            BasicBlock.TYPE_RETURN |
            BasicBlock.TYPE_LOOP_START |
            BasicBlock.TYPE_LOOP_CONTINUE |
            BasicBlock.TYPE_LOOP_END,
        ) &&
        end.getPredecessors().size() === 1 &&
        end.getPredecessors().iterator().next().getLastLineNumber() + 1 >=
          end.getFirstLineNumber()
      ) {
        const extraMembers = createBasicBlockSet();
        if (
          this.recursiveForwardSearchLastLoopMemberIndexes(
            members,
            searchZoneIndexes,
            extraMembers,
            end,
            null,
          )
        ) {
          members.addAll(extraMembers);
          for (const member of extraMembers) {
            if (member.getIndex() >= 0) {
              memberIndexes.set(member.getIndex());
            }
          }
          end = this.searchEndBasicBlock(
            memberIndexes,
            maxOffset,
            extraMembers,
          );
        }
      }
    }

    if (end !== BasicBlock.END) {
      const originalMembers = copyBasicBlockSet(members);
      const extraMembers = createBasicBlockSet();

      for (const member of originalMembers) {
        if (
          member.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH &&
          member !== start
        ) {
          extraMembers.clear();
          if (
            this.recursiveForwardSearchLastLoopMemberIndexes(
              members,
              searchZoneIndexes,
              extraMembers,
              requireBlock(member.getNext()),
              end,
            )
          ) {
            members.addAll(extraMembers);
          }
          extraMembers.clear();
          if (
            this.recursiveForwardSearchLastLoopMemberIndexes(
              members,
              searchZoneIndexes,
              extraMembers,
              requireBlock(member.getBranch()),
              end,
            )
          ) {
            members.addAll(extraMembers);
          }
        }
      }
    }

    return new Loop(start, members, end);
  }

  protected static searchEndBasicBlock(
    memberIndexes: JavaBitSet,
    initialMaxOffset: number,
    members: BasicBlockSet,
  ): BasicBlock {
    let end = BasicBlock.END;
    let maxOffset = initialMaxOffset | 0;

    for (const member of members) {
      switch (member.getType()) {
        case BasicBlock.TYPE_CONDITIONAL_BRANCH: {
          const branch = requireBlock(member.getBranch());
          if (
            !memberIndexes.get(branch.getIndex()) &&
            maxOffset < branch.getFromOffset()
          ) {
            end = branch;
            maxOffset = branch.getFromOffset();
            break;
          }
          const next = requireBlock(member.getNext());
          if (
            !memberIndexes.get(next.getIndex()) &&
            maxOffset < next.getFromOffset()
          ) {
            end = next;
            maxOffset = next.getFromOffset();
          }
          break;
        }
        case BasicBlock.TYPE_STATEMENTS:
        case BasicBlock.TYPE_GOTO: {
          const next = requireBlock(member.getNext());
          if (
            !memberIndexes.get(next.getIndex()) &&
            maxOffset < next.getFromOffset()
          ) {
            end = next;
            maxOffset = next.getFromOffset();
          }
          break;
        }
        case BasicBlock.TYPE_SWITCH_DECLARATION:
          for (const switchCase of member.getSwitchCases()) {
            const target = switchCase.getBasicBlock();
            if (
              !memberIndexes.get(target.getIndex()) &&
              maxOffset < target.getFromOffset()
            ) {
              end = target;
              maxOffset = target.getFromOffset();
            }
          }
          break;
        case BasicBlock.TYPE_TRY_DECLARATION: {
          const next = requireBlock(member.getNext());
          if (
            !memberIndexes.get(next.getIndex()) &&
            maxOffset < next.getFromOffset()
          ) {
            end = next;
            maxOffset = next.getFromOffset();
          }
          for (const exceptionHandler of member.getExceptionHandlers()) {
            const target = exceptionHandler.getBasicBlock();
            if (
              !memberIndexes.get(target.getIndex()) &&
              maxOffset < target.getFromOffset()
            ) {
              end = target;
              maxOffset = target.getFromOffset();
            }
          }
          break;
        }
      }
    }

    return end;
  }

  protected static checkMaxOffset(basicBlock: BasicBlock): number {
    let maxOffset = basicBlock.getFromOffset();

    if (basicBlock.getType() === BasicBlock.TYPE_TRY_DECLARATION) {
      for (const exceptionHandler of basicBlock.getExceptionHandlers()) {
        const offset =
          exceptionHandler.getInternalThrowableName() === null
            ? this.checkThrowBlockOffset(exceptionHandler.getBasicBlock())
            : this.checkSynchronizedBlockOffset(
                exceptionHandler.getBasicBlock(),
              );
        if (maxOffset < offset) {
          maxOffset = offset;
        }
      }
    } else if (basicBlock.getType() === BasicBlock.TYPE_SWITCH_DECLARATION) {
      let lastBlock: BasicBlock | null = null;
      let previousBlock: BasicBlock | null = null;

      for (const switchCase of basicBlock.getSwitchCases()) {
        const block = switchCase.getBasicBlock();
        if (
          lastBlock === null ||
          lastBlock.getFromOffset() < block.getFromOffset()
        ) {
          previousBlock = lastBlock;
          lastBlock = block;
        }
      }

      if (previousBlock !== null) {
        const offset = this.checkSynchronizedBlockOffset(previousBlock);
        if (maxOffset < offset) {
          maxOffset = offset;
        }
      }
    }

    return maxOffset;
  }

  protected static checkSynchronizedBlockOffset(
    basicBlock: BasicBlock,
  ): number {
    const next = requireBlock(basicBlock.getNext());
    if (
      next.getType() === BasicBlock.TYPE_TRY_DECLARATION &&
      ByteCodeUtil.getLastOpcode(basicBlock) === 194
    ) {
      return this.checkThrowBlockOffset(
        next.getExceptionHandlers().getFirst().getBasicBlock(),
      );
    }
    return basicBlock.getFromOffset();
  }

  protected static checkThrowBlockOffset(basicBlock: BasicBlock): number {
    const offset = basicBlock.getFromOffset();
    const watchdog = new JavaBitSet();

    while (
      !basicBlock.matchType(BasicBlock.GROUP_END) &&
      !watchdog.get(basicBlock.getIndex())
    ) {
      watchdog.set(basicBlock.getIndex());
      basicBlock = requireBlock(basicBlock.getNext());
    }

    return basicBlock.getType() === BasicBlock.TYPE_THROW
      ? basicBlock.getFromOffset()
      : offset;
  }

  protected static recursiveForwardSearchToTarget(
    visited: JavaBitSet,
    searchZoneIndexes: DominatorBitSet,
    current: BasicBlock,
    target: BasicBlock,
  ): void {
    if (
      !current.matchType(BasicBlock.GROUP_END) &&
      !visited.get(current.getIndex()) &&
      searchZoneIndexes.get(current.getIndex())
    ) {
      visited.set(current.getIndex());

      if (current !== target) {
        this.recursiveForwardSearchToTarget(
          visited,
          searchZoneIndexes,
          requireBlock(current.getNext()),
          target,
        );
        this.recursiveForwardSearchToTarget(
          visited,
          searchZoneIndexes,
          requireBlock(current.getBranch()),
          target,
        );

        for (const switchCase of current.getSwitchCases()) {
          this.recursiveForwardSearchToTarget(
            visited,
            searchZoneIndexes,
            switchCase.getBasicBlock(),
            target,
          );
        }
        for (const exceptionHandler of current.getExceptionHandlers()) {
          this.recursiveForwardSearchToTarget(
            visited,
            searchZoneIndexes,
            exceptionHandler.getBasicBlock(),
            target,
          );
        }

        if (current.getType() === BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR) {
          visited.set(requireBlock(current.getNext()).getIndex());
        }
      }
    }
  }

  protected static recursiveForwardSearchToOffset(
    visited: JavaBitSet,
    searchZoneIndexes: DominatorBitSet,
    current: BasicBlock,
    maxOffset: number,
  ): void {
    if (
      !current.matchType(
        BasicBlock.TYPE_END |
          BasicBlock.TYPE_LOOP_START |
          BasicBlock.TYPE_LOOP_CONTINUE |
          BasicBlock.TYPE_LOOP_END |
          BasicBlock.TYPE_SWITCH_BREAK,
      ) &&
      !visited.get(current.getIndex()) &&
      searchZoneIndexes.get(current.getIndex()) &&
      current.getFromOffset() <= maxOffset
    ) {
      visited.set(current.getIndex());

      this.recursiveForwardSearchToOffset(
        visited,
        searchZoneIndexes,
        requireBlock(current.getNext()),
        maxOffset,
      );
      this.recursiveForwardSearchToOffset(
        visited,
        searchZoneIndexes,
        requireBlock(current.getBranch()),
        maxOffset,
      );

      for (const switchCase of current.getSwitchCases()) {
        this.recursiveForwardSearchToOffset(
          visited,
          searchZoneIndexes,
          switchCase.getBasicBlock(),
          maxOffset,
        );
      }
      for (const exceptionHandler of current.getExceptionHandlers()) {
        this.recursiveForwardSearchToOffset(
          visited,
          searchZoneIndexes,
          exceptionHandler.getBasicBlock(),
          maxOffset,
        );
      }

      if (current.getType() === BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR) {
        visited.set(requireBlock(current.getNext()).getIndex());
      }
    }
  }

  protected static recursiveForwardSearchLastLoopMemberIndexes(
    members: BasicBlockSet,
    searchZoneIndexes: JavaBitSet,
    set: BasicBlockSet,
    current: BasicBlock,
    end: BasicBlock | null,
  ): boolean {
    if (current === end || members.contains(current) || set.contains(current)) {
      return true;
    }

    if (current.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)) {
      const next = requireBlock(current.getNext());
      if (
        !this.inSearchZone(next, searchZoneIndexes) ||
        !this.predecessorsInSearchZone(current, searchZoneIndexes)
      ) {
        searchZoneIndexes.clear(current.getIndex());
        return true;
      }
      set.add(current);
      return this.recursiveForwardSearchLastLoopMemberIndexes(
        members,
        searchZoneIndexes,
        set,
        next,
        end,
      );
    }

    if (current.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
      const next = requireBlock(current.getNext());
      const branch = requireBlock(current.getBranch());
      if (
        !this.inSearchZone(next, searchZoneIndexes) ||
        !this.inSearchZone(branch, searchZoneIndexes) ||
        !this.predecessorsInSearchZone(current, searchZoneIndexes)
      ) {
        searchZoneIndexes.clear(current.getIndex());
        return true;
      }
      set.add(current);
      const nextResult = this.recursiveForwardSearchLastLoopMemberIndexes(
        members,
        searchZoneIndexes,
        set,
        next,
        end,
      );
      const branchResult = this.recursiveForwardSearchLastLoopMemberIndexes(
        members,
        searchZoneIndexes,
        set,
        branch,
        end,
      );
      return nextResult || branchResult;
    }

    if (current.matchType(BasicBlock.GROUP_END)) {
      if (!this.predecessorsInSearchZone(current, searchZoneIndexes)) {
        if (current.getIndex() >= 0) {
          searchZoneIndexes.clear(current.getIndex());
        }
      } else {
        set.add(current);
      }
      return true;
    }

    return false;
  }

  protected static predecessorsInSearchZone(
    basicBlock: BasicBlock,
    searchZoneIndexes: DominatorBitSet,
  ): boolean {
    for (const predecessor of basicBlock.getPredecessors()) {
      if (!this.inSearchZone(predecessor, searchZoneIndexes)) {
        return false;
      }
    }
    return true;
  }

  protected static inSearchZone(
    basicBlock: BasicBlock,
    searchZoneIndexes: DominatorBitSet,
  ): boolean {
    return (
      basicBlock.matchType(
        BasicBlock.TYPE_END |
          BasicBlock.TYPE_RETURN |
          BasicBlock.TYPE_RET |
          BasicBlock.TYPE_LOOP_END |
          BasicBlock.TYPE_LOOP_START |
          BasicBlock.TYPE_INFINITE_GOTO |
          BasicBlock.TYPE_JUMP,
      ) || searchZoneIndexes.get(basicBlock.getIndex())
    );
  }

  protected static recheckEndBlock(
    members: BasicBlockSet,
    end: BasicBlock,
  ): BasicBlock {
    let hasExternalPredecessor = false;

    for (const predecessor of end.getPredecessors()) {
      if (!members.contains(predecessor)) {
        hasExternalPredecessor = true;
        break;
      }
    }

    if (hasExternalPredecessor) {
      return end;
    }

    let newEnd: BasicBlock | null = null;

    for (const member of members) {
      if (member.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)) {
        const block = requireBlock(member.getNext());
        if (block !== end && !members.contains(block)) {
          newEnd = block;
          break;
        }
      } else if (member.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
        let block = requireBlock(member.getNext());
        if (block !== end && !members.contains(block)) {
          newEnd = block;
          break;
        }
        block = requireBlock(member.getBranch());
        if (block !== end && !members.contains(block)) {
          newEnd = block;
          break;
        }
      }
    }

    if (newEnd === null || end.getFromOffset() >= newEnd.getFromOffset()) {
      return end;
    }

    if (
      end.matchType(
        BasicBlock.TYPE_RETURN |
          BasicBlock.TYPE_RETURN_VALUE |
          BasicBlock.TYPE_THROW,
      )
    ) {
      members.add(end);
      return newEnd;
    }

    if (
      end.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR) &&
      requireBlock(end.getNext()) === newEnd
    ) {
      members.add(end);
      return newEnd;
    }

    return end;
  }

  protected static reduceLoop(loop: Loop): BasicBlock {
    const start = loop.getStart();
    const members = loop.getMembers();
    if (members === null) {
      throw javaError("NullPointerException");
    }
    const end = this.recheckEndBlock(
      members,
      requireBlock(loop.getEnd()),
    );
    let toOffset = start.getToOffset();

    const controlFlowGraph = start.getControlFlowGraph();
    if (controlFlowGraph === null) {
      throw javaError("NullPointerException");
    }
    const loopBlock = controlFlowGraph.newBasicBlock(
      BasicBlock.TYPE_LOOP,
      start.getFromOffset(),
      start.getToOffset(),
    );

    const startPredecessors = start.getPredecessors().iterator();
    while (startPredecessors.hasNext()) {
      const predecessor = startPredecessors.next();
      if (!members.contains(predecessor)) {
        predecessor.replace(start, loopBlock);
        loopBlock.getPredecessors().add(predecessor);
        startPredecessors.remove();
      }
    }

    loopBlock.setSub1(start);

    for (const member of members) {
      if (member.matchType(BasicBlock.GROUP_SINGLE_SUCCESSOR)) {
        const block = requireBlock(member.getNext());
        if (block === start) {
          member.setNext(BasicBlock.LOOP_START);
        } else if (block === end) {
          member.setNext(BasicBlock.LOOP_END);
        } else if (
          !members.contains(block) &&
          block.getPredecessors().size() > 1
        ) {
          member.setNext(this.newJumpBasicBlock(member, block));
        }
      } else if (member.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH) {
        let block = requireBlock(member.getNext());
        if (block === start) {
          member.setNext(BasicBlock.LOOP_START);
        } else if (block === end) {
          member.setNext(BasicBlock.LOOP_END);
        } else if (
          !members.contains(block) &&
          block.getPredecessors().size() > 1
        ) {
          member.setNext(this.newJumpBasicBlock(member, block));
        }

        block = requireBlock(member.getBranch());
        if (block === start) {
          member.setBranch(BasicBlock.LOOP_START);
        } else if (block === end) {
          member.setBranch(BasicBlock.LOOP_END);
        } else if (
          !members.contains(block) &&
          block.getPredecessors().size() > 1
        ) {
          member.setBranch(this.newJumpBasicBlock(member, block));
        }
      } else if (member.getType() === BasicBlock.TYPE_SWITCH_DECLARATION) {
        for (const switchCase of member.getSwitchCases()) {
          const block = switchCase.getBasicBlock();
          if (block === start) {
            switchCase.setBasicBlock(BasicBlock.LOOP_START);
          } else if (block === end) {
            switchCase.setBasicBlock(BasicBlock.LOOP_END);
          } else if (
            !members.contains(block) &&
            block.getPredecessors().size() > 1
          ) {
            switchCase.setBasicBlock(
              this.newJumpBasicBlock(member, block),
            );
          }
        }
      }

      if (toOffset < member.getToOffset()) {
        toOffset = member.getToOffset();
      }
    }

    loopBlock.setNext(end);
    end.replace(members, loopBlock);
    start.getPredecessors().clear();
    loopBlock.setToOffset(toOffset);

    return loopBlock;
  }

  protected static newJumpBasicBlock(
    basicBlock: BasicBlock,
    target: BasicBlock,
  ): BasicBlock {
    const predecessors = new BasicBlockSet();
    predecessors.add(basicBlock);
    target.getPredecessors().remove(basicBlock);

    const controlFlowGraph = basicBlock.getControlFlowGraph();
    if (controlFlowGraph === null) {
      throw javaError("NullPointerException");
    }
    return controlFlowGraph.newBasicBlock(
      BasicBlock.TYPE_JUMP,
      basicBlock.getFromOffset(),
      target.getFromOffset(),
      predecessors,
    );
  }

  public static reduce(cfg: ControlFlowGraph): void {
    const dominators = this.buildDominatorIndexes(cfg);
    const loops = this.identifyNaturalLoops(cfg, dominators);
    const loopsLength = loops.size();

    for (let index = 0; index < loopsLength; index++) {
      const loop = loops.get(index);
      const startBlock = loop.getStart();
      const loopBlock = this.reduceLoop(loop);

      for (let otherIndex = loopsLength - 1; otherIndex > index; otherIndex--) {
        const otherLoop = loops.get(otherIndex);
        if (otherLoop.getStart() === startBlock) {
          otherLoop.setStart(loopBlock);
        }

        const otherMembers = otherLoop.getMembers();
        if (otherMembers === null) {
          throw javaError("NullPointerException");
        }
        if (otherMembers.contains(startBlock)) {
          const members = loop.getMembers();
          if (members === null) {
            throw javaError("NullPointerException");
          }
          otherMembers.removeAll(members);
          otherMembers.add(loopBlock);
        }

        if (otherLoop.getEnd() === startBlock) {
          otherLoop.setEnd(loopBlock);
        }
      }
    }
  }
}
