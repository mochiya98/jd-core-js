import { Constant } from "./Constant.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantMethodType. */
export class ConstantMethodType extends Constant {
  protected descriptorIndex: number;

  public constructor(descriptorIndex: number) {
    super(Constant.CONSTANT_MethodType);
    this.descriptorIndex = descriptorIndex | 0;
  }

  public getDescriptorIndex(): number {
    return this.descriptorIndex;
  }
}
