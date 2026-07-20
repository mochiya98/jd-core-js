/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Type } from "../type/Type.ts";
import type { BaseLocalVariableDeclarator } from "./BaseLocalVariableDeclarator.ts";
import type { Declaration } from "./Declaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";

export class LocalVariableDeclaration implements Declaration {
  protected fina1 = false;
  protected type: Type | null;
  protected localVariableDeclarators: BaseLocalVariableDeclarator | null;

  public constructor(
    type: Type | null,
    localVariableDeclarators: BaseLocalVariableDeclarator | null,
  ) {
    this.type = type;
    this.localVariableDeclarators = localVariableDeclarators;
  }

  public isFinal(): boolean {
    return this.fina1;
  }

  public setFinal(fina1: boolean): void {
    this.fina1 = fina1;
  }

  public getType(): Type | null {
    return this.type;
  }

  public getLocalVariableDeclarators(): BaseLocalVariableDeclarator | null {
    return this.localVariableDeclarators;
  }

  public setLocalVariableDeclarators(
    localVariableDeclarators: BaseLocalVariableDeclarator | null,
  ): void {
    this.localVariableDeclarators = localVariableDeclarators;
  }

  public accept(visitor: DeclarationVisitor): void {
    visitor.visitLocalVariableDeclaration(this);
  }
}
