/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BaseLocalVariableDeclarator } from "./BaseLocalVariableDeclarator.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { VariableInitializer } from "./VariableInitializer.ts";

export class LocalVariableDeclarator extends BaseLocalVariableDeclarator<LocalVariableDeclarator> {
  protected lineNumber = 0;
  protected name: string | null;
  protected dimension = 0;
  protected variableInitializer: VariableInitializer | null = null;

  public constructor(name: string | null);
  public constructor(
    name: string | null,
    variableInitializer: VariableInitializer | null,
  );
  public constructor(
    lineNumber: number,
    name: string | null,
    variableInitializer: VariableInitializer | null,
  );
  public constructor(
    lineNumberOrName: number | string | null,
    nameOrVariableInitializer?: string | VariableInitializer | null,
    variableInitializer?: VariableInitializer | null,
  ) {
    super();

    if (typeof lineNumberOrName === "number") {
      this.lineNumber = lineNumberOrName | 0;
      this.name = nameOrVariableInitializer as string | null;
      this.variableInitializer = variableInitializer as VariableInitializer | null;
      return;
    }

    this.name = lineNumberOrName;

    if (arguments.length >= 2) {
      this.variableInitializer =
        nameOrVariableInitializer as VariableInitializer | null;
    }
  }

  public getName(): string | null {
    return this.name;
  }

  public setName(name: string | null): void {
    this.name = name;
  }

  public getDimension(): number {
    return this.dimension;
  }

  public setDimension(dimension: number): void {
    this.dimension = dimension | 0;
  }

  public override getLineNumber(): number {
    return this.lineNumber;
  }

  public getVariableInitializer(): VariableInitializer | null {
    return this.variableInitializer;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitLocalVariableDeclarator(this);
  }

  public override toString(): string {
    return `LocalVariableDeclarator{name=${this.name}, dimension${this.dimension}, variableInitializer=${this.variableInitializer}}`;
  }
}
