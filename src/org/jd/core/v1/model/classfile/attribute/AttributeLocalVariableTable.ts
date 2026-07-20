/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Attribute } from "./Attribute.ts";
import type { LocalVariable } from "./LocalVariable.ts";

export class AttributeLocalVariableTable implements Attribute {
  protected localVariableTable: (LocalVariable | null)[] | null;

  public constructor(localVariableTable: (LocalVariable | null)[] | null) {
    this.localVariableTable = localVariableTable;
  }

  public getLocalVariableTable(): (LocalVariable | null)[] | null {
    return this.localVariableTable;
  }
}
