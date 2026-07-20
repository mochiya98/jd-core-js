import type { Printer } from "../../src/org/jd/core/v1/api/printer/Printer.ts";

function javaString(value: string | null): string {
  return value === null ? "null" : value;
}

/** Test-only adaptation of the Printer example in the upstream README. */
export class SourcePrinter implements Printer {
  protected static readonly TAB = "  ";
  protected static readonly NEWLINE = "\n";

  protected indentationCount = 0;
  protected sb = "";

  public toString(): string {
    return this.sb;
  }

  public start(
    _maxLineNumber: number,
    _majorVersion: number,
    _minorVersion: number,
  ): void {}

  public end(): void {}

  public printText(text: string | null): void {
    this.sb += javaString(text);
  }

  public printNumericConstant(constant: string | null): void {
    this.sb += javaString(constant);
  }

  public printStringConstant(
    constant: string | null,
    _ownerInternalName: string | null,
  ): void {
    this.sb += javaString(constant);
  }

  public printKeyword(keyword: string | null): void {
    this.sb += javaString(keyword);
  }

  public printDeclaration(
    _type: number,
    _internalTypeName: string | null,
    name: string | null,
    _descriptor: string | null,
  ): void {
    this.sb += javaString(name);
  }

  public printReference(
    _type: number,
    _internalTypeName: string | null,
    name: string | null,
    _descriptor: string | null,
    _ownerInternalName: string | null,
  ): void {
    this.sb += javaString(name);
  }

  public indent(): void {
    this.indentationCount = (this.indentationCount + 1) | 0;
  }

  public unindent(): void {
    this.indentationCount = (this.indentationCount - 1) | 0;
  }

  public startLine(_lineNumber: number): void {
    for (let index = 0; index < this.indentationCount; index++) {
      this.sb += SourcePrinter.TAB;
    }
  }

  public endLine(): void {
    this.sb += SourcePrinter.NEWLINE;
  }

  public extraLine(count: number): void {
    count |= 0;
    while (count-- > 0) {
      this.sb += SourcePrinter.NEWLINE;
    }
  }

  public startMarker(_type: number): void {}

  public endMarker(_type: number): void {}
}
