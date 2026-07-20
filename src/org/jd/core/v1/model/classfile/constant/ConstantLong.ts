import { Constant } from "./Constant.ts";
import { ConstantValue } from "./ConstantValue.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantLong. */
export class ConstantLong extends ConstantValue {
  protected value: bigint;

  public constructor(value: bigint) {
    super(Constant.CONSTANT_Long);
    this.value = BigInt.asIntN(64, value);
  }

  public getValue(): bigint {
    return this.value;
  }
}
