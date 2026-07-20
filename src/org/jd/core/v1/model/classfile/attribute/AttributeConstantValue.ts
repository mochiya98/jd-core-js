import type { ConstantValue } from "../constant/ConstantValue.ts";
import type { Attribute } from "./Attribute.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.AttributeConstantValue. */
export class AttributeConstantValue implements Attribute {
  protected constantValue: ConstantValue | null;

  public constructor(constantValue: ConstantValue | null) {
    this.constantValue = constantValue;
  }

  public getConstantValue(): ConstantValue | null {
    return this.constantValue;
  }
}
