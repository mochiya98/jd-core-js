/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DefaultList } from "../../../util/DefaultList.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import { TypeDeclaration } from "./TypeDeclaration.ts";

export class ModuleDeclarationModuleInfo {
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
    let text = `ModuleInfo{name=${String(this.name)}, flags=${this.flags}`;

    if (this.version !== null) {
      text += `, version=${this.version}`;
    }

    return `${text}}`;
  }
}

export class ModuleDeclarationPackageInfo {
  protected internalName: string | null;
  protected flags: number;
  protected moduleInfoNames: DefaultList<string | null> | null;

  public constructor(
    internalName: string | null,
    flags: number,
    moduleInfoNames: DefaultList<string | null> | null,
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

  public getModuleInfoNames(): DefaultList<string | null> | null {
    return this.moduleInfoNames;
  }

  public toString(): string {
    let text = `PackageInfo{internalName=${String(this.internalName)}, flags=${this.flags}`;

    if (this.moduleInfoNames !== null) {
      text += `, moduleInfoNames=${String(this.moduleInfoNames)}`;
    }

    return `${text}}`;
  }
}

export class ModuleDeclarationServiceInfo {
  protected interfaceTypeName: string | null;
  protected implementationTypeNames: DefaultList<string | null> | null;

  public constructor(
    interfaceTypeName: string | null,
    implementationTypeNames: DefaultList<string | null> | null,
  ) {
    this.interfaceTypeName = interfaceTypeName;
    this.implementationTypeNames = implementationTypeNames;
  }

  public getInterfaceTypeName(): string | null {
    return this.interfaceTypeName;
  }

  public getImplementationTypeNames(): DefaultList<string | null> | null {
    return this.implementationTypeNames;
  }

  public toString(): string {
    let text = `ServiceInfo{interfaceTypeName=${String(this.interfaceTypeName)}`;

    if (this.implementationTypeNames !== null) {
      text += `, implementationTypeNames=${String(this.implementationTypeNames)}`;
    }

    return `${text}}`;
  }
}

export class ModuleDeclaration extends TypeDeclaration {
  public static readonly ModuleInfo = ModuleDeclarationModuleInfo;
  public static readonly PackageInfo = ModuleDeclarationPackageInfo;
  public static readonly ServiceInfo = ModuleDeclarationServiceInfo;

  protected version: string | null;
  protected requires: DefaultList<ModuleDeclarationModuleInfo | null> | null;
  protected exports: DefaultList<ModuleDeclarationPackageInfo | null> | null;
  protected opens: DefaultList<ModuleDeclarationPackageInfo | null> | null;
  protected uses: DefaultList<string | null> | null;
  protected provides: DefaultList<ModuleDeclarationServiceInfo | null> | null;

  public constructor(
    flags: number,
    internalName: string | null,
    name: string | null,
    version: string | null,
    requires: DefaultList<ModuleDeclarationModuleInfo | null> | null,
    exportsValue: DefaultList<ModuleDeclarationPackageInfo | null> | null,
    opens: DefaultList<ModuleDeclarationPackageInfo | null> | null,
    uses: DefaultList<string | null> | null,
    provides: DefaultList<ModuleDeclarationServiceInfo | null> | null,
  ) {
    super(null, flags, internalName, name, null);
    this.version = version;
    this.requires = requires;
    this.exports = exportsValue;
    this.opens = opens;
    this.uses = uses;
    this.provides = provides;
  }

  public getVersion(): string | null {
    return this.version;
  }

  public getRequires(): DefaultList<ModuleDeclarationModuleInfo | null> | null {
    return this.requires;
  }

  public getExports(): DefaultList<ModuleDeclarationPackageInfo | null> | null {
    return this.exports;
  }

  public getOpens(): DefaultList<ModuleDeclarationPackageInfo | null> | null {
    return this.opens;
  }

  public getUses(): DefaultList<string | null> | null {
    return this.uses;
  }

  public getProvides(): DefaultList<ModuleDeclarationServiceInfo | null> | null {
    return this.provides;
  }

  public override accept(visitor: DeclarationVisitor): void {
    visitor.visitModuleDeclaration(this);
  }

  public override toString(): string {
    return `ModuleDeclaration{${String(this.internalTypeName)}}`;
  }
}
