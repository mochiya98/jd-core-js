/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Attribute } from "./Attribute.ts";
import type { BootstrapMethod } from "./BootstrapMethod.ts";

export class AttributeBootstrapMethods implements Attribute {
  protected bootstrapMethods: (BootstrapMethod | null)[] | null;

  public constructor(bootstrapMethods: (BootstrapMethod | null)[] | null) {
    this.bootstrapMethods = bootstrapMethods;
  }

  public getBootstrapMethods(): (BootstrapMethod | null)[] | null {
    return this.bootstrapMethods;
  }
}
