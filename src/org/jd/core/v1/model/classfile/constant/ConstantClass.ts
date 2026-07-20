import { Constant } from "./Constant.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantClass. */
export class ConstantClass extends Constant {
  protected nameIndex: number;

  public constructor(nameIndex: number) {
    super(Constant.CONSTANT_Class);
    this.nameIndex = nameIndex | 0;
  }

  public getNameIndex(): number {
    return this.nameIndex;
  }
}
