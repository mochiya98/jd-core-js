/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Attribute } from "./Attribute.ts";
import type { ConstantClass } from "../constant/ConstantClass.ts";

export class AttributeModuleMainClass implements Attribute {
  protected mainClass: ConstantClass | null;

  public constructor(mainClass: ConstantClass | null) {
    this.mainClass = mainClass;
  }

  public getMainClass(): ConstantClass | null {
    return this.mainClass;
  }
}
