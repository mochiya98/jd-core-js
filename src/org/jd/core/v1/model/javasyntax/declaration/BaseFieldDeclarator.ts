/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Base } from "../../../util/Base.ts";
import type { Declaration } from "./Declaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { FieldDeclaration } from "./FieldDeclaration.ts";
import type { FieldDeclarator } from "./FieldDeclarator.ts";

export abstract class BaseFieldDeclarator<
  FieldDeclaratorValue extends Declaration = FieldDeclarator,
  FieldDeclarationValue extends Declaration = FieldDeclaration,
> extends Base<FieldDeclaratorValue> implements Declaration {
  public abstract setFieldDeclaration(
    fieldDeclaration: FieldDeclarationValue,
  ): void;

  public abstract accept(visitor: DeclarationVisitor): void;
}
