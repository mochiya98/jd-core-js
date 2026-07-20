import { Constant } from "./Constant.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantNameAndType. */
export class ConstantNameAndType extends Constant {
  protected nameIndex: number;
  protected descriptorIndex: number;

  public constructor(nameIndex: number, descriptorIndex: number) {
    super(Constant.CONSTANT_NameAndType);
    this.nameIndex = nameIndex | 0;
    this.descriptorIndex = descriptorIndex | 0;
  }

  public getNameIndex(): number {
    return this.nameIndex;
  }

  public getDescriptorIndex(): number {
    return this.descriptorIndex;
  }
}
