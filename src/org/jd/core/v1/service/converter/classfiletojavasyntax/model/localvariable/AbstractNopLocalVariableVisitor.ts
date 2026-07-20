/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { GenericLocalVariable } from "./GenericLocalVariable.ts";
import type { LocalVariableVisitor } from "./LocalVariableVisitor.ts";
import type { ObjectLocalVariable } from "./ObjectLocalVariable.ts";
import type { PrimitiveLocalVariable } from "./PrimitiveLocalVariable.ts";

export abstract class AbstractNopLocalVariableVisitor<
  GenericLocalVariableValue = GenericLocalVariable,
  ObjectLocalVariableValue = ObjectLocalVariable,
  PrimitiveLocalVariableValue = PrimitiveLocalVariable,
> implements
    LocalVariableVisitor<
      GenericLocalVariableValue,
      ObjectLocalVariableValue,
      PrimitiveLocalVariableValue
    >
{
  public visitGenericLocalVariable(
    _localVariable: GenericLocalVariableValue,
  ): void {}

  public visitObjectLocalVariable(
    _localVariable: ObjectLocalVariableValue,
  ): void {}

  public visitPrimitiveLocalVariable(
    _localVariable: PrimitiveLocalVariableValue,
  ): void {}
}
