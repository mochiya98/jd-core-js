/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

export { UNKNOWN_LINE_NUMBER } from "../../../api/printer/Printer.ts";
import type { Type } from "../type/Type.ts";
import type { BaseExpression } from "./BaseExpression.ts";

export interface Expression extends BaseExpression {
  getLineNumber(): number;
  getType(): Type;
  getPriority(): number;
}
