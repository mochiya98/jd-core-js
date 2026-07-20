/** Port of org.jd.core.v1.model.classfile.constant.Constant. */
export abstract class Constant {
  public static readonly CONSTANT_Unknown = 0;
  public static readonly CONSTANT_Utf8 = 1;
  public static readonly CONSTANT_Integer = 3;
  public static readonly CONSTANT_Float = 4;
  public static readonly CONSTANT_Long = 5;
  public static readonly CONSTANT_Double = 6;
  public static readonly CONSTANT_Class = 7;
  public static readonly CONSTANT_String = 8;
  public static readonly CONSTANT_FieldRef = 9;
  public static readonly CONSTANT_MethodRef = 10;
  public static readonly CONSTANT_InterfaceMethodRef = 11;
  public static readonly CONSTANT_NameAndType = 12;
  public static readonly CONSTANT_MethodHandle = 15;
  public static readonly CONSTANT_MethodType = 16;
  public static readonly CONSTANT_InvokeDynamic = 18;
  public static readonly CONSTANT_MemberRef = 19;

  protected tag: number;

  public constructor(tag: number) {
    this.tag = (tag << 24) >> 24;
  }

  public getTag(): number {
    return this.tag;
  }
}
