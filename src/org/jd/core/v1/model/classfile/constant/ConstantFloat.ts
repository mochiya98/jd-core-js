import { Constant } from "./Constant.ts";
import { ConstantValue } from "./ConstantValue.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantFloat. */
export class ConstantFloat extends ConstantValue {
  protected value: number;

  public constructor(value: number) {
    super(Constant.CONSTANT_Float);
    this.value = Math.fround(value);
  }

  public getValue(): number {
    return this.value;
  }
}
