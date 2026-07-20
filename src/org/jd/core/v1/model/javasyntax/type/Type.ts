/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "./BaseType.ts";
import type { TypeArgument } from "./TypeArgument.ts";

export interface Type extends BaseType<Type>, TypeArgument {
  getName(): string;
  getDescriptor(): string;
  getDimension(): number;
  createType(dimension: number): Type;
}
