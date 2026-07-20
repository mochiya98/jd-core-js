/** Port of org.jd.core.v1.model.message.Message. */
export class Message {
  protected headers = new Map<string, unknown>();
  protected body: unknown;

  public constructor(body: unknown = null) {
    this.body = body ?? null;
  }

  public getHeader<T>(name: string): T | null;
  public getHeader<T>(name: string, defaultValue: T): T;
  public getHeader<T>(name: string, defaultValue?: T): T | null {
    const value = this.headers.get(name);

    if (arguments.length >= 2 && value == null) {
      return defaultValue as T;
    }

    return (value ?? null) as T | null;
  }

  public setHeader(name: string, value: unknown): void {
    this.headers.set(name, value ?? null);
  }

  public removeHeader(name: string): unknown {
    const value = this.headers.get(name);
    this.headers.delete(name);
    return value ?? null;
  }

  public getBody<T>(): T | null {
    return this.body as T | null;
  }

  public setBody(body: unknown): void {
    this.body = body ?? null;
  }
}
