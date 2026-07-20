/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { javaStringArrayObjectToString } from "./JavaStringArrayObject.ts";

export class PackageInfo {
  protected internalName: string | null;
  protected flags: number;
  protected moduleInfoNames: (string | null)[] | null;

  public constructor(
    internalName: string | null,
    flags: number,
    moduleInfoNames: (string | null)[] | null,
  ) {
    this.internalName = internalName;
    this.flags = flags | 0;
    this.moduleInfoNames = moduleInfoNames;
  }

  public getInternalName(): string | null {
    return this.internalName;
  }

  public getFlags(): number {
    return this.flags;
  }

  public getModuleInfoNames(): (string | null)[] | null {
    return this.moduleInfoNames;
  }

  public toString(): string {
    let text = `PackageInfo{internalName=${this.internalName}, flags=${this.flags}`;

    if (this.moduleInfoNames !== null) {
      text += `, moduleInfoNames=${javaStringArrayObjectToString(this.moduleInfoNames)}`;
    }

    return `${text}}`;
  }
}
