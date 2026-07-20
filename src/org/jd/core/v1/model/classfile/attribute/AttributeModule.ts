/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Attribute } from "./Attribute.ts";
import type { ModuleInfo } from "./ModuleInfo.ts";
import type { PackageInfo } from "./PackageInfo.ts";
import type { ServiceInfo } from "./ServiceInfo.ts";

export class AttributeModule implements Attribute {
  protected name: string | null;
  protected flags: number;
  protected version: string | null;

  protected requires: (ModuleInfo | null)[] | null;
  protected exports: (PackageInfo | null)[] | null;
  protected opens: (PackageInfo | null)[] | null;
  protected uses: (string | null)[] | null;
  protected provides: (ServiceInfo | null)[] | null;

  public constructor(
    name: string | null,
    flags: number,
    version: string | null,
    requires: (ModuleInfo | null)[] | null,
    exports: (PackageInfo | null)[] | null,
    opens: (PackageInfo | null)[] | null,
    uses: (string | null)[] | null,
    provides: (ServiceInfo | null)[] | null,
  ) {
    this.name = name;
    this.flags = flags | 0;
    this.version = version;
    this.requires = requires;
    this.exports = exports;
    this.opens = opens;
    this.uses = uses;
    this.provides = provides;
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

  public getRequires(): (ModuleInfo | null)[] | null {
    return this.requires;
  }

  public getExports(): (PackageInfo | null)[] | null {
    return this.exports;
  }

  public getOpens(): (PackageInfo | null)[] | null {
    return this.opens;
  }

  public getUses(): (string | null)[] | null {
    return this.uses;
  }

  public getProvides(): (ServiceInfo | null)[] | null {
    return this.provides;
  }
}
