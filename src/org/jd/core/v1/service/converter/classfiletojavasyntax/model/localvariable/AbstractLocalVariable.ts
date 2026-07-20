/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "../../../../../model/javasyntax/type/BaseType.ts";
import type { Type } from "../../../../../model/javasyntax/type/Type.ts";
import { DefaultList } from "../../../../../util/DefaultList.ts";
import type { Frame } from "./Frame.ts";
import type { LocalVariableReference } from "./LocalVariableReference.ts";
import type { LocalVariableVisitor } from "./LocalVariableVisitor.ts";

export abstract class AbstractLocalVariable {
  protected frame: Frame | null = null;
  protected next: AbstractLocalVariable | null = null;
  protected declared: boolean;
  protected index: number;
  protected fromOffset: number;
  protected toOffset: number;
  protected name: string | null;
  protected references = new DefaultList<
    LocalVariableReference<AbstractLocalVariable>
  >();
  protected variablesOnRight: Set<AbstractLocalVariable> | null = null;
  protected variablesOnLeft: Set<AbstractLocalVariable> | null = null;

  public constructor(index: number, offset: number, name: string | null);
  public constructor(
    index: number,
    offset: number,
    name: string | null,
    declared: boolean,
  );
  public constructor(
    index: number,
    offset: number,
    name: string | null,
    declared?: boolean,
  ) {
    const javaOffset = offset | 0;
    this.declared = declared ?? javaOffset === 0;
    this.index = index | 0;
    this.fromOffset = javaOffset;
    this.toOffset = javaOffset;
    this.name = name;
  }

  public getFrame(): Frame | null {
    return this.frame;
  }

  public setFrame(frame: Frame | null): void {
    this.frame = frame;
  }

  public getNext(): AbstractLocalVariable | null {
    return this.next;
  }

  public setNext(next: AbstractLocalVariable | null): void {
    this.next = next;
  }

  public isDeclared(): boolean {
    return this.declared;
  }

  public setDeclared(declared: boolean): void {
    this.declared = declared;
  }

  public getIndex(): number {
    return this.index;
  }

  public getFromOffset(): number {
    return this.fromOffset;
  }

  public setFromOffset(fromOffset: number): void {
    this.fromOffset = fromOffset | 0;
  }

  public getToOffset(): number {
    return this.toOffset;
  }

  public setToOffset(offset: number): void;
  public setToOffset(offset: number, force: boolean): void;
  public setToOffset(offset: number, force?: boolean): void {
    const javaOffset = offset | 0;

    if (force === true) {
      this.toOffset = javaOffset;
      return;
    }

    if (this.fromOffset > javaOffset) {
      this.fromOffset = javaOffset;
    }
    if (this.toOffset < javaOffset) {
      this.toOffset = javaOffset;
    }
  }

  public abstract getType(): Type;

  public getName(): string | null {
    return this.name;
  }

  public setName(name: string | null): void {
    this.name = name;
  }

  public abstract getDimension(): number;

  public abstract accept(visitor: LocalVariableVisitor): void;

  public getReferences(): DefaultList<
    LocalVariableReference<AbstractLocalVariable>
  > {
    return this.references;
  }

  public addReference(
    reference: LocalVariableReference<AbstractLocalVariable>,
  ): void {
    this.references.add(reference);
  }

  public abstract isAssignableFrom(
    typeBounds: Map<string, BaseType>,
    type: Type,
  ): boolean;
  public abstract isAssignableFrom(
    typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): boolean;

  public abstract typeOnRight(
    typeBounds: Map<string, BaseType>,
    type: Type,
  ): void;

  public abstract typeOnLeft(
    typeBounds: Map<string, BaseType>,
    type: Type,
  ): void;

  public abstract variableOnRight(
    typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void;

  public abstract variableOnLeft(
    typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void;

  protected fireChangeEvent(typeBounds: Map<string, BaseType>): void {
    if (this.variablesOnLeft !== null) {
      for (const variable of this.variablesOnLeft) {
        variable.variableOnRight(typeBounds, this);
      }
    }
    if (this.variablesOnRight !== null) {
      for (const variable of this.variablesOnRight) {
        variable.variableOnLeft(typeBounds, this);
      }
    }
  }

  protected addVariableOnLeft(variable: AbstractLocalVariable): void {
    if (this.variablesOnLeft === null) {
      this.variablesOnLeft = new Set<AbstractLocalVariable>();
    }

    if (!this.variablesOnLeft.has(variable)) {
      this.variablesOnLeft.add(variable);
      variable.addVariableOnRight(this);
    }
  }

  protected addVariableOnRight(variable: AbstractLocalVariable): void {
    if (this.variablesOnRight === null) {
      this.variablesOnRight = new Set<AbstractLocalVariable>();
    }

    if (!this.variablesOnRight.has(variable)) {
      this.variablesOnRight.add(variable);
      variable.addVariableOnLeft(this);
    }
  }

  public isPrimitiveLocalVariable(): boolean {
    return false;
  }
}
