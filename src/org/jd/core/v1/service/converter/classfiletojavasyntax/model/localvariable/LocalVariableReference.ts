/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { AbstractLocalVariable } from "./AbstractLocalVariable.ts";

export interface LocalVariableReference<
  LocalVariableValue = AbstractLocalVariable,
> {
  getLocalVariable(): LocalVariableValue;
  setLocalVariable(localVariable: LocalVariableValue): void;
}
