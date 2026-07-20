/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { BaseElementValuePair } from "./BaseElementValuePair.ts";
import type { ElementValue } from "./ElementValue.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";

export class ElementValuePair extends BaseElementValuePair {
  protected name: string | null;
  protected elementValue: ElementValue | null;

  public constructor(name: string | null, elementValue: ElementValue | null) {
    super();
    this.name = name;
    this.elementValue = elementValue;
  }

  public getName(): string | null {
    return this.name;
  }

  public getElementValue(): ElementValue | null {
    return this.elementValue;
  }

  public override accept(visitor: ReferenceVisitor): void {
    visitor.visitElementValuePair(this);
  }

  public override toString(): string {
    return `ElementValuePair{name=${String(this.name)}, elementValue=${String(this.elementValue)}}`;
  }
}
