import { Constant } from "./Constant.ts";

/** Port of org.jd.core.v1.model.classfile.constant.ConstantMethodHandle. */
export class ConstantMethodHandle extends Constant {
  protected referenceKind: number;
  protected referenceIndex: number;

  public constructor(referenceKind: number, referenceIndex: number) {
    super(Constant.CONSTANT_MethodHandle);
    this.referenceKind = referenceKind | 0;
    this.referenceIndex = referenceIndex | 0;
  }

  public getReferenceKind(): number {
    return this.referenceKind;
  }

  public getReferenceIndex(): number {
    return this.referenceIndex;
  }
}
