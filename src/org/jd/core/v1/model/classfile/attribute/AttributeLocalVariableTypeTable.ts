/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Attribute } from "./Attribute.ts";
import type { LocalVariableType } from "./LocalVariableType.ts";

export class AttributeLocalVariableTypeTable implements Attribute {
  protected localVariableTypeTable: (LocalVariableType | null)[] | null;

  public constructor(localVariableTypeTable: (LocalVariableType | null)[] | null) {
    this.localVariableTypeTable = localVariableTypeTable;
  }

  public getLocalVariableTypeTable(): (LocalVariableType | null)[] | null {
    return this.localVariableTypeTable;
  }
}
