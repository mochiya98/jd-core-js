/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

export class BootstrapMethod {
  protected bootstrapMethodRef: number;
  protected bootstrapArguments: number[] | null;

  public constructor(bootstrapMethodRef: number, bootstrapArguments: number[] | null) {
    this.bootstrapMethodRef = bootstrapMethodRef | 0;
    this.bootstrapArguments = bootstrapArguments;
  }

  public getBootstrapMethodRef(): number {
    return this.bootstrapMethodRef;
  }

  public getBootstrapArguments(): number[] | null {
    return this.bootstrapArguments;
  }
}
