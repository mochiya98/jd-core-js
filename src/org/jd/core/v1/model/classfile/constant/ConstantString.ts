import { Constant } from "./Constant.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantString. */
export class ConstantString extends Constant {
  protected stringIndex: number;

  public constructor(stringIndex: number) {
    super(Constant.CONSTANT_String);
    this.stringIndex = stringIndex | 0;
  }

  public getStringIndex(): number {
    return this.stringIndex;
  }
}
