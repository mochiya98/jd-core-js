/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { LocalVariableDeclarator } from "../../../../../../model/javasyntax/declaration/LocalVariableDeclarator.ts";
import type { VariableInitializer } from "../../../../../../model/javasyntax/declaration/VariableInitializer.ts";
import { AbstractLocalVariable } from "../../localvariable/AbstractLocalVariable.ts";
import type { LocalVariableReference } from "../../localvariable/LocalVariableReference.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireLocalVariable(
  localVariable: AbstractLocalVariable | null | undefined,
): AbstractLocalVariable {
  if (localVariable === null || localVariable === undefined) {
    throw javaError("NullPointerException");
  }

  return localVariable;
}

export class ClassFileLocalVariableDeclarator
  extends LocalVariableDeclarator
  implements LocalVariableReference<AbstractLocalVariable>
{
  protected localVariable: AbstractLocalVariable;

  public constructor(localVariable: AbstractLocalVariable);
  public constructor(
    lineNumber: number,
    localVariable: AbstractLocalVariable,
    variableInitializer: VariableInitializer | null,
  );
  public constructor(
    lineNumberOrLocalVariable: number | AbstractLocalVariable,
    localVariable?: AbstractLocalVariable,
    variableInitializer?: VariableInitializer | null,
  ) {
    if (typeof lineNumberOrLocalVariable === "number") {
      super(lineNumberOrLocalVariable, null, variableInitializer ?? null);
      this.localVariable = localVariable as AbstractLocalVariable;
      return;
    }

    super(null);
    this.localVariable = lineNumberOrLocalVariable;
  }

  public override getName(): string | null {
    return requireLocalVariable(this.localVariable).getName();
  }

  public override setName(name: string | null): void {
    requireLocalVariable(this.localVariable).setName(name);
  }

  public getLocalVariable(): AbstractLocalVariable {
    return this.localVariable;
  }

  public setLocalVariable(localVariable: AbstractLocalVariable): void {
    this.localVariable = localVariable;
  }

  public override toString(): string {
    const localVariable = requireLocalVariable(this.localVariable);
    return `ClassFileLocalVariableDeclarator{name=${String(localVariable.getName())}, dimension${this.dimension}, variableInitializer=${String(this.variableInitializer)}}`;
  }
}
