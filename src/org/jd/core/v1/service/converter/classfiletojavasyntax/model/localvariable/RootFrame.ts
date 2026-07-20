/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { TypeMaker } from "../../util/TypeMaker.ts";
import type { AbstractLocalVariable } from "./AbstractLocalVariable.ts";
import { Frame } from "./Frame.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

export class RootFrame extends Frame {
  public constructor() {
    super(null, null);
  }

  public override updateLocalVariableInForStatements(
    typeMaker: TypeMaker,
  ): void {
    if (this.children !== null) {
      for (const child of this.children) {
        child.updateLocalVariableInForStatements(typeMaker);
      }
    }
  }

  public override createDeclarations(containsLineNumber: boolean): void {
    if (this.children !== null) {
      for (const child of this.children) {
        child.createDeclarations(containsLineNumber);
      }
    }
  }

  public override getLocalVariable(index: number): AbstractLocalVariable | null {
    const javaIndex = index | 0;

    if (javaIndex < 0) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${javaIndex} out of bounds for length ${this.localVariableArray.length}`,
      );
    }

    if (javaIndex < this.localVariableArray.length) {
      return this.localVariableArray[javaIndex] as AbstractLocalVariable | null;
    }

    return null;
  }
}
