/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseType } from "./BaseType.ts";
import { TypeParameter } from "./TypeParameter.ts";
import type { TypeParameterVisitor } from "./TypeParameterVisitor.ts";

export class TypeParameterWithTypeBounds extends TypeParameter {
  protected typeBounds: BaseType | null;

  public constructor(identifier: string | null, typeBounds: BaseType | null) {
    super(identifier);
    this.typeBounds = typeBounds;
  }

  public getTypeBounds(): BaseType {
    return this.typeBounds as BaseType;
  }

  public override accept(visitor: TypeParameterVisitor): void {
    visitor.visitTypeParameterWithTypeBounds(this);
  }

  public override toString(): string {
    return `TypeParameter{identifier=${String(this.identifier)}, typeBounds=${String(this.typeBounds)}}`;
  }
}
