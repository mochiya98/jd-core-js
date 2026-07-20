import { Constant } from "./Constant.ts";
import { ConstantValue } from "./ConstantValue.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantInteger. */
export class ConstantInteger extends ConstantValue {
  protected value: number;

  public constructor(value: number) {
    super(Constant.CONSTANT_Integer);
    this.value = value | 0;
  }

  public getValue(): number {
    return this.value;
  }
}
