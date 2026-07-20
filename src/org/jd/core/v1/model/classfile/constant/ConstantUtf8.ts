import { Constant } from "./Constant.ts";
import { ConstantValue } from "./ConstantValue.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantUtf8. */
export class ConstantUtf8 extends ConstantValue {
  protected value: string | null;

  public constructor(value: string | null) {
    super(Constant.CONSTANT_Utf8);
    this.value = value;
  }

  public getValue(): string | null {
    return this.value;
  }
}
