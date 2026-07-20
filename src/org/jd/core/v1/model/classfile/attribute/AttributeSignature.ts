import type { Attribute } from "./Attribute.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.AttributeSignature. */
export class AttributeSignature implements Attribute {
  protected signature: string | null;

  public constructor(signature: string | null) {
    this.signature = signature;
  }

  public getSignature(): string | null {
    return this.signature;
  }

  public toString(): string {
    return `AttributeSignature{signature=${this.signature}}`;
  }
}
