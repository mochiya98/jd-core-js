/** Port of org.jd.core.v1.model.classfile.attribute.MethodParameter. */
export class MethodParameter {
  protected name: string | null;
  protected access: number;

  public constructor(name: string | null, access: number) {
    this.name = name;
    this.access = access | 0;
  }

  public getName(): string | null {
    return this.name;
  }

  public getAccess(): number {
    return this.access;
  }

  public toString(): string {
    return `Parameter{name=${this.name}, access=${this.access}}`;
  }
}
