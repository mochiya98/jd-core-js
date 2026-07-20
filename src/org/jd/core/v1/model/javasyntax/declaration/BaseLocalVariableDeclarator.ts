/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Base } from "../../../util/Base.ts";
import type { Declaration } from "./Declaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { LocalVariableDeclarator } from "./LocalVariableDeclarator.ts";

export abstract class BaseLocalVariableDeclarator<
  LocalVariableDeclaratorValue extends Declaration = LocalVariableDeclarator,
> extends Base<LocalVariableDeclaratorValue> implements Declaration {
  public abstract getLineNumber(): number;

  public abstract accept(visitor: DeclarationVisitor): void;
}
