/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Method } from "../../../../../model/classfile/Method.ts";
import { DefaultList } from "../../../../../util/DefaultList.ts";
import { BasicBlock, BasicBlockSet } from "./BasicBlock.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

class ControlFlowGraphBasicBlockList extends DefaultList<BasicBlock> {
  public override remove(_index: number): BasicBlock {
    throw javaError("RuntimeException", "Unexpected call");
  }
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.model.cfg.ControlFlowGraph. */
export class ControlFlowGraph {
  protected method: Method | null;
  protected list: DefaultList<BasicBlock> = new ControlFlowGraphBasicBlockList();
  protected offsetToLineNumbers: number[] | null = null;

  public constructor(method: Method | null) {
    this.method = method;
  }

  public getMethod(): Method | null {
    return this.method;
  }

  public getBasicBlocks(): DefaultList<BasicBlock> {
    return this.list;
  }

  public getStart(): BasicBlock {
    return this.list.get(0);
  }

  public newBasicBlock(original: BasicBlock): BasicBlock;
  public newBasicBlock(fromOffset: number, toOffset: number): BasicBlock;
  public newBasicBlock(
    type: number,
    fromOffset: number,
    toOffset: number,
  ): BasicBlock;
  public newBasicBlock(
    type: number,
    fromOffset: number,
    toOffset: number,
    inverseCondition: boolean,
  ): BasicBlock;
  public newBasicBlock(
    type: number,
    fromOffset: number,
    toOffset: number,
    predecessors: BasicBlockSet,
  ): BasicBlock;
  public newBasicBlock(
    originalOrTypeOrFromOffset: BasicBlock | number,
    fromOffsetOrToOffset?: number,
    toOffset?: number,
    inverseConditionOrPredecessors?: boolean | BasicBlockSet,
  ): BasicBlock {
    let basicBlock: BasicBlock;

    if (originalOrTypeOrFromOffset instanceof BasicBlock) {
      basicBlock = new BasicBlock(
        this,
        this.list.size(),
        originalOrTypeOrFromOffset,
      );
    } else if (arguments.length === 2) {
      basicBlock = new BasicBlock(
        this,
        this.list.size(),
        BasicBlock.TYPE_DELETED,
        originalOrTypeOrFromOffset,
        fromOffsetOrToOffset as number,
        true,
      );
    } else if (inverseConditionOrPredecessors instanceof BasicBlockSet) {
      basicBlock = new BasicBlock(
        this,
        this.list.size(),
        originalOrTypeOrFromOffset,
        fromOffsetOrToOffset as number,
        toOffset as number,
        true,
        inverseConditionOrPredecessors,
      );
    } else {
      basicBlock = new BasicBlock(
        this,
        this.list.size(),
        originalOrTypeOrFromOffset,
        fromOffsetOrToOffset as number,
        toOffset as number,
        inverseConditionOrPredecessors ?? true,
      );
    }

    this.list.add(basicBlock);
    return basicBlock;
  }

  public setOffsetToLineNumbers(offsetToLineNumbers: number[] | null): void {
    this.offsetToLineNumbers = offsetToLineNumbers;
  }

  public getLineNumber(offset: number): number {
    if (this.offsetToLineNumbers === null) {
      return 0;
    }
    const normalizedOffset = offset | 0;
    const lineNumber = this.offsetToLineNumbers[normalizedOffset];
    if (lineNumber === undefined) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${normalizedOffset} out of bounds for length ${this.offsetToLineNumbers.length}`,
      );
    }
    return lineNumber | 0;
  }
}
