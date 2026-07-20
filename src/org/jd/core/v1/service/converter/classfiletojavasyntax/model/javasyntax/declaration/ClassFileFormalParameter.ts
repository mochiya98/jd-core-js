/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { FormalParameter } from "../../../../../../model/javasyntax/declaration/FormalParameter.ts";
import type { Reference } from "../../../../../../model/javasyntax/reference/Reference.ts";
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

function requireType(type: Type | null | undefined): Type {
  if (type === null || type === undefined) {
    throw javaError("NullPointerException");
  }

  return type;
}

export class ClassFileFormalParameter
  extends FormalParameter
  implements LocalVariableReference<AbstractLocalVariable>
{
  protected localVariable: AbstractLocalVariable;

  public constructor(localVariable: AbstractLocalVariable);
  public constructor(localVariable: AbstractLocalVariable, varargs: boolean);
  public constructor(
    annotationReferences: Reference | null,
    localVariable: AbstractLocalVariable,
    varargs: boolean,
  );
  public constructor(
    annotationReferencesOrLocalVariable: Reference | AbstractLocalVariable | null,
    localVariableOrVarargs?: AbstractLocalVariable | boolean,
    varargs?: boolean,
  ) {
    if (arguments.length === 1) {
      super(null, null);
      this.localVariable =
        annotationReferencesOrLocalVariable as AbstractLocalVariable;
      return;
    }

    if (arguments.length === 2) {
      super(null, localVariableOrVarargs as boolean, null);
      this.localVariable =
        annotationReferencesOrLocalVariable as AbstractLocalVariable;
      return;
    }

    super(
      annotationReferencesOrLocalVariable as Reference | null,
      null,
      varargs as boolean,
      null,
    );
    this.localVariable = localVariableOrVarargs as AbstractLocalVariable;
  }

  public override getType(): Type {
    return requireLocalVariable(this.localVariable).getType();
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
    let text = "ClassFileFormalParameter{";

    if (this.annotationReferences !== null) {
      text += `${String(this.annotationReferences)} `;
    }

    const localVariable = requireLocalVariable(this.localVariable);
    const type = localVariable.getType();

    if (this.varargs) {
      const nonNullType = requireType(type);
      const dimension = (nonNullType.getDimension() - 1) | 0;
      text += `${String(nonNullType.createType(dimension))}... `;
    } else {
      text += `${String(type)} `;
    }

    return `${text}${String(localVariable.getName())}}`;
  }
}
