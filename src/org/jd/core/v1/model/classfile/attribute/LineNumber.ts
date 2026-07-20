/** Port of org.jd.core.v1.model.classfile.attribute.LineNumber. */
export class LineNumber {
  protected startPc: number;
  protected lineNumber: number;

  public constructor(startPc: number, lineNumber: number) {
    this.startPc = startPc | 0;
    this.lineNumber = lineNumber | 0;
  }

  public getStartPc(): number {
    return this.startPc;
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public toString(): string {
    return `LineNumber{startPc=${this.startPc}, lineNumber=${this.lineNumber}}`;
  }
}
