/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { javaStringArrayObjectToString } from "./JavaStringArrayObject.ts";

export class ServiceInfo {
  protected interfaceTypeName: string | null;
  protected implementationTypeNames: (string | null)[] | null;

  public constructor(
    interfaceTypeName: string | null,
    implementationTypeNames: (string | null)[] | null,
  ) {
    this.interfaceTypeName = interfaceTypeName;
    this.implementationTypeNames = implementationTypeNames;
  }

  public getInterfaceTypeName(): string | null {
    return this.interfaceTypeName;
  }

  public getImplementationTypeNames(): (string | null)[] | null {
    return this.implementationTypeNames;
  }

  public toString(): string {
    let text = `ServiceInfo{interfaceTypeName=${this.interfaceTypeName}`;

    if (this.implementationTypeNames !== null) {
      text += `, implementationTypeNames=${javaStringArrayObjectToString(this.implementationTypeNames)}`;
    }

    return `${text}}`;
  }
}
