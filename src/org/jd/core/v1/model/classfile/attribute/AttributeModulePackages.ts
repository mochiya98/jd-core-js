/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Attribute } from "./Attribute.ts";

export class AttributeModulePackages implements Attribute {
  protected packageNames: (string | null)[] | null;

  public constructor(packageNames: (string | null)[] | null) {
    this.packageNames = packageNames;
  }

  public getPackageNames(): (string | null)[] | null {
    return this.packageNames;
  }
}
