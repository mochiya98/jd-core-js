/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BasicBlock } from "../model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../model/cfg/ControlFlowGraph.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.ControlFlowGraphGotoReducer. */
export class ControlFlowGraphGotoReducer {
  public static reduce(cfg: ControlFlowGraph): void {
    if (cfg === null) {
      throw javaError("NullPointerException");
    }

    for (const basicBlock of cfg.getBasicBlocks()) {
      if (basicBlock === null) {
        throw javaError("NullPointerException");
      }
      if (basicBlock.getType() !== BasicBlock.TYPE_GOTO) {
        continue;
      }

      const successor = basicBlock.getNext();

      if (basicBlock === successor) {
        basicBlock.getPredecessors().remove(basicBlock);
        basicBlock.setType(BasicBlock.TYPE_INFINITE_GOTO);
        continue;
      }
      if (successor === null) {
        throw javaError("NullPointerException");
      }

      const successorPredecessors = successor.getPredecessors();
      successorPredecessors.remove(basicBlock);

      for (const predecessor of basicBlock.getPredecessors()) {
        predecessor.replace(basicBlock, successor);
        successorPredecessors.add(predecessor);
      }

      basicBlock.setType(BasicBlock.TYPE_DELETED);
    }
  }
}
