import { Constant } from "./Constant.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantValue. */
export abstract class ConstantValue extends Constant {
  protected constructor(tag: number) {
    super(tag);
  }
}
