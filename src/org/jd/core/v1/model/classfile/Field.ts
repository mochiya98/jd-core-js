import type { Attribute } from "./attribute/Attribute.ts";

/** Port of org.jd.core.v1.model.classfile.Field. */
export class Field {
  protected accessFlags: number;
  protected name: string | null;
  protected descriptor: string | null;
  protected attributes: Map<string | null, Attribute | null> | null;

  public constructor(
    accessFlags: number,
    name: string | null,
    descriptor: string | null,
    attributes: Map<string | null, Attribute | null> | null,
  ) {
    this.accessFlags = accessFlags | 0;
    this.name = name;
    this.descriptor = descriptor;
    this.attributes = attributes;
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

  public toString(): string {
    return `Field{${this.name} ${this.descriptor}}`;
  }
}
