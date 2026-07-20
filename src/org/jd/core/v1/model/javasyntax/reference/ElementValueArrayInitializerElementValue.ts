/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseElementValue } from "./BaseElementValue.ts";
import { ElementValue } from "./ElementValue.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";

export class ElementValueArrayInitializerElementValue extends ElementValue {
  protected elementValueArrayInitializer: BaseElementValue | null;

  public constructor();
  public constructor(elementValueArrayInitializer: BaseElementValue | null);
  public constructor(elementValueArrayInitializer: BaseElementValue | null = null) {
    super();
    this.elementValueArrayInitializer = elementValueArrayInitializer;
  }

  public getElementValueArrayInitializer(): BaseElementValue | null {
    return this.elementValueArrayInitializer;
  }

  public override accept(visitor: ReferenceVisitor): void {
    visitor.visitElementValueArrayInitializerElementValue(this);
  }

  public override toString(): string {
    return `ElementValueArrayInitializerElementValue{${String(this.elementValueArrayInitializer)}}`;
  }
}
