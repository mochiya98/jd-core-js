/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { LocalVariableReferenceExpression } from "../../../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { Type } from "../../../../../../model/javasyntax/type/Type.ts";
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

export class ClassFileLocalVariableReferenceExpression
  extends LocalVariableReferenceExpression
  implements LocalVariableReference<AbstractLocalVariable>
{
  protected offset: number;
  protected localVariable: AbstractLocalVariable;

  public constructor(
    lineNumber: number,
    offset: number,
    localVariable: AbstractLocalVariable,
  ) {
    super(
      lineNumber,
      null as unknown as Type,
      null as unknown as string,
    );
    this.offset = offset | 0;
    this.localVariable = localVariable;
    requireLocalVariable(localVariable).addReference(this);
  }

  public getOffset(): number {
    return this.offset;
  }

  public override getType(): Type {
    return requireLocalVariable(this.localVariable).getType();
  }

  public override getName(): string {
    return requireLocalVariable(this.localVariable).getName() as string;
  }

  public getLocalVariable(): AbstractLocalVariable {
    return this.localVariable;
  }

  public setLocalVariable(localVariable: AbstractLocalVariable): void {
    this.localVariable = localVariable;
  }

  public override toString(): string {
    const localVariable = requireLocalVariable(this.localVariable);
    return `ClassFileLocalVariableReferenceExpression{type=${String(localVariable.getType())}, name=${String(localVariable.getName())}}`;
  }
}
