/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

export class ModuleInfo {
  protected name: string | null;
  protected flags: number;
  protected version: string | null;

  public constructor(name: string | null, flags: number, version: string | null) {
    this.name = name;
    this.flags = flags | 0;
    this.version = version;
  }

  public getName(): string | null {
    return this.name;
  }

  public getFlags(): number {
    return this.flags;
  }

  public getVersion(): string | null {
    return this.version;
  }

  public toString(): string {
    let text = `ModuleInfo{name=${this.name}, flags=${this.flags}`;

    if (this.version !== null) {
      text += `, version=${this.version}`;
    }

    return `${text}}`;
  }
}
