/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.processor.ConvertClassFileException. */
export class ConvertClassFileException extends Error {
  public constructor();
  public constructor(message: string | null);
  public constructor(message?: string | null) {
    super(message ?? undefined);
    this.name = "ConvertClassFileException";
  }
}
