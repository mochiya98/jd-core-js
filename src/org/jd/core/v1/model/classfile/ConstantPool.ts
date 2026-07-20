import { Constant } from "./constant/Constant.ts";
import { ConstantClass } from "./constant/ConstantClass.ts";
import { ConstantString } from "./constant/ConstantString.ts";
import { ConstantUtf8 } from "./constant/ConstantUtf8.ts";
import { ConstantValue } from "./constant/ConstantValue.ts";

const constantPackage = "org.jd.core.v1.model.classfile.constant";

function javaError(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function classCastException(constant: Constant, targetName: string): Error {
  const sourceClassName = `${constantPackage}.${constant.constructor.name}`;
  const targetClassName = `${constantPackage}.${targetName}`;

  return javaError(
    "ClassCastException",
    `class ${sourceClassName} cannot be cast to class ${targetClassName} (${sourceClassName} and ${targetClassName} are in unnamed module of loader 'app')`,
  );
}

/** Port of org.jd.core.v1.model.classfile.ConstantPool. */
export class ConstantPool {
  protected constants: Array<Constant | null> | null;

  public constructor(constants: Array<Constant | null> | null) {
    this.constants = constants;
  }

  public getConstant<T extends Constant>(index: number): T | null {
    return this.getArrayConstant(index) as T | null;
  }

  public getConstantTypeName(index: number): string | null {
    const constantClass = this.castConstantClass(this.getArrayConstant(index));

    if (constantClass === null) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantClass.getNameIndex()" because "<local2>" is null',
      );
    }

    const constantUtf8 = this.castConstantUtf8(
      this.getArrayConstant(constantClass.getNameIndex()),
    );

    if (constantUtf8 === null) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantUtf8.getValue()" because "<local3>" is null',
      );
    }

    return constantUtf8.getValue();
  }

  public getConstantString(index: number): string | null {
    const constantString = this.castConstantString(this.getArrayConstant(index));

    if (constantString === null) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantString.getStringIndex()" because "<local2>" is null',
      );
    }

    const constantUtf8 = this.castConstantUtf8(
      this.getArrayConstant(constantString.getStringIndex()),
    );

    if (constantUtf8 === null) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantUtf8.getValue()" because "<local3>" is null',
      );
    }

    return constantUtf8.getValue();
  }

  public getConstantUtf8(index: number): string | null {
    const constantUtf8 = this.castConstantUtf8(this.getArrayConstant(index));

    if (constantUtf8 === null) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "org.jd.core.v1.model.classfile.constant.ConstantUtf8.getValue()" because "<local2>" is null',
      );
    }

    return constantUtf8.getValue();
  }

  public getConstantValue(index: number): ConstantValue | null {
    let constant = this.getArrayConstant(index);

    if (constant !== null && constant.getTag() === Constant.CONSTANT_String) {
      const constantString = this.castConstantString(constant);
      constant = this.getArrayConstant(constantString!.getStringIndex());
    }

    if (constant !== null && !(constant instanceof ConstantValue)) {
      throw classCastException(constant, "ConstantValue");
    }

    return constant;
  }

  public toString(): string {
    return "ConstantPool";
  }

  private getArrayConstant(index: number): Constant | null {
    if (this.constants === null) {
      throw javaError(
        "NullPointerException",
        'Cannot load from object array because "this.constants" is null',
      );
    }

    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= this.constants.length
    ) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${index} out of bounds for length ${this.constants.length}`,
      );
    }

    return this.constants[index] as Constant | null;
  }

  private castConstantClass(constant: Constant | null): ConstantClass | null {
    if (constant !== null && !(constant instanceof ConstantClass)) {
      throw classCastException(constant, "ConstantClass");
    }

    return constant;
  }

  private castConstantString(constant: Constant | null): ConstantString | null {
    if (constant !== null && !(constant instanceof ConstantString)) {
      throw classCastException(constant, "ConstantString");
    }

    return constant;
  }

  private castConstantUtf8(constant: Constant | null): ConstantUtf8 | null {
    if (constant !== null && !(constant instanceof ConstantUtf8)) {
      throw classCastException(constant, "ConstantUtf8");
    }

    return constant;
  }
}
