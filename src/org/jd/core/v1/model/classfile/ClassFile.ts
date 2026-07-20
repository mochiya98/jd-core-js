import type { DefaultList } from "../../util/DefaultList.ts";
import { Constants } from "./Constants.ts";
import type { Field } from "./Field.ts";
import type { Method } from "./Method.ts";
import type { Attribute } from "./attribute/Attribute.ts";

/** Port of org.jd.core.v1.model.classfile.ClassFile. */
export class ClassFile {
  protected majorVersion: number;
  protected minorVersion: number;
  protected accessFlags: number;
  protected internalTypeName: string | null;
  protected superTypeName: string | null;
  protected interfaceTypeNames: (string | null)[] | null;
  protected fields: (Field | null)[] | null;
  protected methods: (Method | null)[] | null;
  protected attributes: Map<string | null, Attribute | null> | null;

  protected outerClassFile: ClassFile | null = null;
  protected innerClassFiles: DefaultList<ClassFile | null> | null = null;

  public constructor(
    majorVersion: number,
    minorVersion: number,
    accessFlags: number,
    internalTypeName: string | null,
    superTypeName: string | null,
    interfaceTypeNames: (string | null)[] | null,
    fields: (Field | null)[] | null,
    methods: (Method | null)[] | null,
    attributes: Map<string | null, Attribute | null> | null,
  ) {
    this.majorVersion = majorVersion | 0;
    this.minorVersion = minorVersion | 0;
    this.accessFlags = accessFlags | 0;
    this.internalTypeName = internalTypeName;
    this.superTypeName = superTypeName;
    this.interfaceTypeNames = interfaceTypeNames;
    this.fields = fields;
    this.methods = methods;
    this.attributes = attributes;
  }

  public getMinorVersion(): number {
    return this.minorVersion;
  }

  public getMajorVersion(): number {
    return this.majorVersion;
  }

  public getAccessFlags(): number {
    return this.accessFlags;
  }

  public setAccessFlags(accessFlags: number): void {
    this.accessFlags = accessFlags | 0;
  }

  public isEnum(): boolean {
    return (this.accessFlags & Constants.ACC_ENUM) !== 0;
  }

  public isAnnotation(): boolean {
    return (this.accessFlags & Constants.ACC_ANNOTATION) !== 0;
  }

  public isInterface(): boolean {
    return (this.accessFlags & Constants.ACC_INTERFACE) !== 0;
  }

  public isModule(): boolean {
    return (this.accessFlags & Constants.ACC_MODULE) !== 0;
  }

  public isStatic(): boolean {
    return (this.accessFlags & Constants.ACC_STATIC) !== 0;
  }

  public getInternalTypeName(): string | null {
    return this.internalTypeName;
  }

  public getSuperTypeName(): string | null {
    return this.superTypeName;
  }

  public getInterfaceTypeNames(): (string | null)[] | null {
    return this.interfaceTypeNames;
  }

  public getFields(): (Field | null)[] | null {
    return this.fields;
  }

  public getMethods(): (Method | null)[] | null {
    return this.methods;
  }

  public getAttribute<T extends Attribute>(name: string | null): T | null {
    if (this.attributes === null) {
      return null;
    }

    return (this.attributes.get(name) ?? null) as T | null;
  }

  public getOuterClassFile(): ClassFile | null {
    return this.outerClassFile;
  }

  public setOuterClassFile(outerClassFile: ClassFile | null): void {
    this.outerClassFile = outerClassFile;
  }

  public getInnerClassFiles(): DefaultList<ClassFile | null> | null {
    return this.innerClassFiles;
  }

  public setInnerClassFiles(
    innerClassFiles: DefaultList<ClassFile | null> | null,
  ): void {
    this.innerClassFiles = innerClassFiles;
  }

  public toString(): string {
    return `ClassFile{${this.internalTypeName}}`;
  }
}
