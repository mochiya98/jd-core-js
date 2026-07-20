/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ConstantValue } from "../constant/ConstantValue.ts";
import type { ElementValue } from "./ElementValue.ts";
import type { ElementValueVisitor } from "./ElementValueVisitor.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.ElementValuePrimitiveType. */
export class ElementValuePrimitiveType implements ElementValue {
  protected type: number;
  protected constValue: ConstantValue | null;

  public constructor(type: number, constValue: ConstantValue | null) {
    this.type = type | 0;
    this.constValue = constValue;
  }

  public getType(): number {
    return this.type;
  }

  public getConstValue<T extends ConstantValue = ConstantValue>(): T | null {
    return this.constValue as T | null;
  }

  public accept(visitor: ElementValueVisitor): void {
    visitor.visitElementValuePrimitiveType(this);
  }
}
