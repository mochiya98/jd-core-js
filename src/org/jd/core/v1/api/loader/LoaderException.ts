/** Port of org.jd.core.v1.api.loader.LoaderException. */
export class LoaderException extends Error {
  public constructor();
  public constructor(message: string);
  public constructor(cause: Error);
  public constructor(messageOrCause?: string | Error) {
    if (messageOrCause instanceof Error) {
      super(messageOrCause.toString(), { cause: messageOrCause });
    } else {
      super(messageOrCause);
    }

    this.name = "LoaderException";
  }
}
