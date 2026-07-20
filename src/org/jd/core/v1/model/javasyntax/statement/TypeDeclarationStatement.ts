/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { TypeDeclaration } from "../declaration/TypeDeclaration.ts";
import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export class TypeDeclarationStatement
  extends BaseStatement
  implements Statement
{
  protected typeDeclaration: TypeDeclaration | null;

  public constructor(typeDeclaration: TypeDeclaration | null) {
    super();
    this.typeDeclaration = typeDeclaration;
  }

  public getTypeDeclaration(): TypeDeclaration | null {
    return this.typeDeclaration;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitTypeDeclarationStatement(this);
  }
}
