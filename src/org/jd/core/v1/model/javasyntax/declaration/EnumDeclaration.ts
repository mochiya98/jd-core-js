/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseExpression } from "../expression/BaseExpression.ts";
import type { Reference } from "../reference/Reference.ts";
import type { BaseType } from "../type/BaseType.ts";
import type { BodyDeclaration } from "./BodyDeclaration.ts";
import type { Declaration } from "./Declaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import { TypeDeclaration } from "./TypeDeclaration.ts";

export class EnumDeclarationConstant implements Declaration {
  protected lineNumber = 0;
  protected annotationReferences: Reference | null = null;
  protected name: string | null = null;
  protected argumentsValue: BaseExpression | null = null;
  protected bodyDeclaration: BodyDeclaration | null = null;

  public constructor(name: string | null);
  public constructor(lineNumber: number, name: string | null);
  public constructor(
    name: string | null,
    argumentsValue: BaseExpression | null,
  );
  public constructor(
    lineNumber: number,
    name: string | null,
    argumentsValue: BaseExpression | null,
  );
  public constructor(
    lineNumber: number,
    name: string | null,
    argumentsValue: BaseExpression | null,
    bodyDeclaration: BodyDeclaration | null,
  );
  public constructor(
    lineNumber: number,
    annotationReferences: Reference | null,
    name: string | null,
    argumentsValue: BaseExpression | null,
    bodyDeclaration: BodyDeclaration | null,
  );
  public constructor(
    lineNumberOrName: number | string | null,
    annotationReferencesOrNameOrArguments?:
      | Reference
      | string
      | BaseExpression
      | null,
    nameOrArguments?: string | BaseExpression | null,
    argumentsOrBodyDeclaration?: BaseExpression | BodyDeclaration | null,
    bodyDeclaration?: BodyDeclaration | null,
  ) {
    if (arguments.length === 1) {
      this.name = lineNumberOrName as string | null;
      return;
    }

    if (arguments.length === 2) {
      if (typeof lineNumberOrName === "number") {
        this.lineNumber = lineNumberOrName | 0;
        this.name = annotationReferencesOrNameOrArguments as string | null;
      } else {
        this.name = lineNumberOrName;
        this.argumentsValue =
          annotationReferencesOrNameOrArguments as BaseExpression | null;
      }
      return;
    }

    this.lineNumber = (lineNumberOrName as number) | 0;

    if (arguments.length === 3) {
      this.name = annotationReferencesOrNameOrArguments as string | null;
      this.argumentsValue = nameOrArguments as BaseExpression | null;
      return;
    }

    if (arguments.length === 4) {
      this.name = annotationReferencesOrNameOrArguments as string | null;
      this.argumentsValue = nameOrArguments as BaseExpression | null;
      this.bodyDeclaration =
        argumentsOrBodyDeclaration as BodyDeclaration | null;
      return;
    }

    this.annotationReferences =
      annotationReferencesOrNameOrArguments as Reference | null;
    this.name = nameOrArguments as string | null;
    this.argumentsValue =
      argumentsOrBodyDeclaration as BaseExpression | null;
    this.bodyDeclaration = bodyDeclaration ?? null;
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public getAnnotationReferences(): Reference | null {
    return this.annotationReferences;
  }

  public getName(): string | null {
    return this.name;
  }

  public getArguments(): BaseExpression | null {
    return this.argumentsValue;
  }

  public setArguments(argumentsValue: BaseExpression | null): void {
    this.argumentsValue = argumentsValue;
  }

  public getBodyDeclaration(): BodyDeclaration | null {
    return this.bodyDeclaration;
  }

  public accept(visitor: DeclarationVisitor): void {
    visitor.visitEnumDeclarationConstant(this);
  }
}

export class EnumDeclaration extends TypeDeclaration {
  public static readonly Constant = EnumDeclarationConstant;

  protected interfaces: BaseType | null = null;
  protected constants: Array<EnumDeclarationConstant | null> | null = null;

  public constructor(
    flags: number,
    internalName: string | null,
    name: string | null,
    constants: Array<EnumDeclarationConstant | null> | null,
    bodyDeclaration: BodyDeclaration | null,
  );
  public constructor(
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    interfaces: BaseType | null,
    constants: Array<EnumDeclarationConstant | null> | null,
    bodyDeclaration: BodyDeclaration | null,
  );
  public constructor(
    annotationReferencesOrFlags: Reference | number | null,
    flagsOrInternalName: number | string | null,
    internalNameOrName: string | null,
    nameOrConstants: string | Array<EnumDeclarationConstant | null> | null,
    interfacesOrBodyDeclaration: BaseType | BodyDeclaration | null,
    constants?: Array<EnumDeclarationConstant | null> | null,
    bodyDeclaration?: BodyDeclaration | null,
  ) {
    if (arguments.length === 5) {
      super(
        null,
        annotationReferencesOrFlags as number,
        flagsOrInternalName as string | null,
        internalNameOrName,
        interfacesOrBodyDeclaration as BodyDeclaration | null,
      );
      this.constants =
        nameOrConstants as Array<EnumDeclarationConstant | null> | null;
      return;
    }

    super(
      annotationReferencesOrFlags as Reference | null,
      flagsOrInternalName as number,
      internalNameOrName,
      nameOrConstants as string | null,
      bodyDeclaration ?? null,
    );
    this.interfaces = interfacesOrBodyDeclaration as BaseType | null;
    this.constants = constants ?? null;
  }

  public getInterfaces(): BaseType | null {
    return this.interfaces;
  }

  public getConstants(): Array<EnumDeclarationConstant | null> | null {
    return this.constants;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitEnumDeclaration(this);
  }

  public override toString(): string {
    return `EnumDeclaration{${String(this.internalTypeName)}}`;
  }
}
