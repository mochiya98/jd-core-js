/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BodyDeclaration } from "../../../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import {
  EnumDeclaration,
  EnumDeclarationConstant,
} from "../../../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { BaseExpression } from "../../../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Reference } from "../../../../../../model/javasyntax/reference/Reference.ts";
import type { BaseType } from "../../../../../../model/javasyntax/type/BaseType.ts";
import type { ClassFileBodyDeclaration } from "./ClassFileBodyDeclaration.ts";
import type { ClassFileTypeDeclaration } from "./ClassFileTypeDeclaration.ts";

export class ClassFileEnumDeclarationClassFileConstant extends EnumDeclarationConstant {
  protected index: number;

  public constructor(
    lineNumber: number,
    name: string | null,
    index: number,
    argumentsValue: BaseExpression | null,
    bodyDeclaration: BodyDeclaration | null,
  ) {
    super(lineNumber, name, argumentsValue, bodyDeclaration);
    this.index = index | 0;
  }

  public getIndex(): number {
    return this.index;
  }

  public override toString(): string {
    return `ClassFileConstant{${String(this.name)} : ${this.index}}`;
  }
}

export class ClassFileEnumDeclaration
  extends EnumDeclaration
  implements ClassFileTypeDeclaration
{
  public static readonly ClassFileConstant =
    ClassFileEnumDeclarationClassFileConstant;

  protected firstLineNumber: number;

  public constructor(
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    interfaces: BaseType | null,
    bodyDeclaration: ClassFileBodyDeclaration | null,
  ) {
    super(
      annotationReferences,
      flags,
      internalName,
      name,
      interfaces,
      null,
      bodyDeclaration,
    );
    this.firstLineNumber =
      bodyDeclaration === null ? 0 : bodyDeclaration.getFirstLineNumber() | 0;
  }

  public setFlags(flags: number): void {
    this.flags = flags | 0;
  }

  public setConstants(
    constants: Array<EnumDeclarationConstant | null> | null,
  ): void {
    this.constants = constants;
  }

  public getFirstLineNumber(): number {
    return this.firstLineNumber;
  }

  public override toString(): string {
    return `ClassFileEnumDeclaration{${String(this.internalTypeName)}, firstLineNumber=${this.firstLineNumber}}`;
  }
}
