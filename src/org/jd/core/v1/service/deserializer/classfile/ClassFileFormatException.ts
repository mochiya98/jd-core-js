/** Port of org.jd.core.v1.service.deserializer.classfile.ClassFileFormatException. */
export class ClassFileFormatException extends Error {
  public constructor();
  public constructor(message: string | null);
  public constructor(message?: string | null) {
    super(message ?? undefined);
    this.name = "ClassFileFormatException";
  }
}
