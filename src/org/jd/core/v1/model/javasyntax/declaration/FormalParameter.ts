/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Reference } from "../reference/Reference.ts";
import type { Type } from "../type/Type.ts";
import { BaseFormalParameter } from "./BaseFormalParameter.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class FormalParameter extends BaseFormalParameter<FormalParameter> {
  protected annotationReferences: Reference | null = null;
  protected fina1 = false;
  protected type: Type | null;
  protected varargs = false;
  protected name: string | null;

  public constructor(type: Type | null, name: string | null);
  public constructor(
    annotationReferences: Reference | null,
    type: Type | null,
    name: string | null,
  );
  public constructor(
    type: Type | null,
    varargs: boolean,
    name: string | null,
  );
  public constructor(
    annotationReferences: Reference | null,
    type: Type | null,
    varargs: boolean,
    name: string | null,
  );
  public constructor(
    first: Reference | Type | null,
    second: Type | string | boolean | null,
    third?: string | boolean | null,
    fourth?: string | null,
  ) {
    super();

    if (arguments.length === 2) {
      this.type = first as Type | null;
      this.name = second as string | null;
      return;
    }

    if (arguments.length === 3 && typeof second === "boolean") {
      this.type = first as Type | null;
      this.varargs = second;
      this.name = third as string | null;
      return;
    }

    this.annotationReferences = first as Reference | null;
    this.type = second as Type | null;

    if (arguments.length === 3) {
      this.name = third as string | null;
      return;
    }

    this.varargs = third as boolean;
    this.name = fourth ?? null;
  }

  public getAnnotationReferences(): Reference | null {
    return this.annotationReferences;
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

  public isVarargs(): boolean {
    return this.varargs;
  }

  public getName(): string | null {
    return this.name;
  }

  public setName(name: string | null): void {
    this.name = name;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitFormalParameter(this);
  }

  public override toString(): string {
    let text = "FormalParameter{";

    if (this.annotationReferences !== null) {
      text += `${String(this.annotationReferences)} `;
    }

    if (this.varargs) {
      if (this.type === null) {
        throw javaError("NullPointerException");
      }

      const dimension = (this.type.getDimension() - 1) | 0;
      text += `${String(this.type.createType(dimension))}... `;
    } else {
      text += `${String(this.type)} `;
    }

    return `${text}${String(this.name)}}`;
  }
}
