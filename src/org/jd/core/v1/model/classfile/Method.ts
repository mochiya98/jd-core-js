import type { Attribute } from "./attribute/Attribute.ts";
import { ConstantPool } from "./ConstantPool.ts";

/** Port of org.jd.core.v1.model.classfile.Method. */
export class Method {
  protected accessFlags: number;
  protected name: string | null;
  protected descriptor: string | null;
  protected attributes: Map<string | null, Attribute | null> | null;
  protected constants: ConstantPool | null;

  public constructor(
    accessFlags: number,
    name: string | null,
    descriptor: string | null,
    attributes: Map<string | null, Attribute | null> | null,
    constants: ConstantPool | null,
  ) {
    this.accessFlags = accessFlags | 0;
    this.name = name;
    this.descriptor = descriptor;
    this.attributes = attributes;
    this.constants = constants;
  }

  public getAccessFlags(): number {
    return this.accessFlags;
  }

  public getName(): string | null {
    return this.name;
  }

  public getDescriptor(): string | null {
    return this.descriptor;
  }

  public getAttribute<T extends Attribute>(name: string | null): T | null {
    if (this.attributes === null) {
      return null;
    }

    return (this.attributes.get(name) ?? null) as T | null;
  }

  public getConstants(): ConstantPool | null {
    return this.constants;
  }

  public toString(): string {
    return `Method{${this.name} ${this.descriptor}}`;
  }
}
