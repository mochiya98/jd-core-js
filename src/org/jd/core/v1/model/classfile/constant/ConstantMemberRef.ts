import { Constant } from "./Constant.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantMemberRef. */
export class ConstantMemberRef extends Constant {
  protected classIndex: number;
  protected nameAndTypeIndex: number;

  public constructor(classIndex: number, nameAndTypeIndex: number) {
    super(Constant.CONSTANT_MemberRef);
    this.classIndex = classIndex | 0;
    this.nameAndTypeIndex = nameAndTypeIndex | 0;
  }

  public getClassIndex(): number {
    return this.classIndex;
  }

  public getNameAndTypeIndex(): number {
    return this.nameAndTypeIndex;
  }
}
