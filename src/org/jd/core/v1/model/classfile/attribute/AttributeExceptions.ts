import type { Attribute } from "./Attribute.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.AttributeExceptions. */
export class AttributeExceptions implements Attribute {
  protected exceptionTypeNames: (string | null)[] | null;

  public constructor(exceptionTypeNames: (string | null)[] | null) {
    this.exceptionTypeNames = exceptionTypeNames;
  }

  public getExceptionTypeNames(): (string | null)[] | null {
    return this.exceptionTypeNames;
  }
}
