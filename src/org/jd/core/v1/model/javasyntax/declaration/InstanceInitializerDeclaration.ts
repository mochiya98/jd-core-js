/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseStatement } from "../statement/BaseStatement.ts";
import { BaseMemberDeclaration } from "./BaseMemberDeclaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { MemberDeclaration } from "./MemberDeclaration.ts";

export class InstanceInitializerDeclaration
  extends BaseMemberDeclaration
  implements MemberDeclaration
{
  protected descriptor: string | null;
  protected statements: BaseStatement | null;

  public constructor(
    descriptor: string | null,
    statements: BaseStatement | null,
  ) {
    super();
    this.descriptor = descriptor;
    this.statements = statements;
  }

  public getDescriptor(): string | null {
    return this.descriptor;
  }

  public getStatements(): BaseStatement | null {
    return this.statements;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitInstanceInitializerDeclaration(this);
  }

  public override toString(): string {
    return "InstanceInitializerDeclaration{}";
  }
}
