/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

export class InnerClass {
  protected innerTypeName: string | null;
  protected outerTypeName: string | null;
  protected innerName: string | null;
  protected innerAccessFlags: number;

  public constructor(
    innerTypeName: string | null,
    outerTypeName: string | null,
    innerName: string | null,
    innerAccessFlags: number,
  ) {
    this.innerTypeName = innerTypeName;
    this.outerTypeName = outerTypeName;
    this.innerName = innerName;
    this.innerAccessFlags = innerAccessFlags | 0;
  }

  public getInnerTypeName(): string | null {
    return this.innerTypeName;
  }

  public getOuterTypeName(): string | null {
    return this.outerTypeName;
  }

  public getInnerName(): string | null {
    return this.innerName;
  }

  public getInnerAccessFlags(): number {
    return this.innerAccessFlags;
  }
}
