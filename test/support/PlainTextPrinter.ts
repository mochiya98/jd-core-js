import type { Printer } from "../../src/org/jd/core/v1/api/printer/Printer.ts";

function javaString(value: unknown): string {
  return value === null ? "null" : String(value);
}

/** Test-only port of org.jd.core.v1.printer.PlainTextPrinter. */
export class PlainTextPrinter implements Printer {
  protected static readonly TAB = "  ";
  protected static readonly NEWLINE = "\n";

  protected indentationCount = 0;
  protected sb = "";
  protected realLineNumber = 0;
  protected formatWidth: number | null = null;

  protected escapeUnicodeCharacters: boolean;

  public constructor(escapeUnicodeCharacters = false) {
    this.escapeUnicodeCharacters = escapeUnicodeCharacters;
  }

  public init(): void {
    this.sb = "";
    this.realLineNumber = 0;
    this.indentationCount = 0;
  }

  public toString(): string {
    return this.sb;
  }

  public start(maxLineNumber: number, _majorVersion: number, _minorVersion: number): void {
    this.indentationCount = 0;
    maxLineNumber |= 0;

    if (maxLineNumber === 0) {
      this.formatWidth = 4;
      return;
    }

    let width = 2;
    while (maxLineNumber >= 10) {
      width++;
      maxLineNumber = Math.trunc(maxLineNumber / 10);
    }
    this.formatWidth = width;
  }

  public end(): void {}

  public printText(text: string): void {
    if (!this.escapeUnicodeCharacters) {
      this.append(text);
      return;
    }

    for (let index = 0; index < text.length; index++) {
      const codeUnit = text.charCodeAt(index);
      if (codeUnit < 127) {
        this.sb += String.fromCharCode(codeUnit);
      } else {
        this.sb += `\\u${codeUnit.toString(16).toUpperCase().padStart(4, "0")}`;
      }
    }
  }

  public printNumericConstant(constant: string): void {
    this.append(constant);
  }

  public printStringConstant(constant: string, _ownerInternalName: string | null): void {
    this.printText(constant);
  }

  public printKeyword(keyword: string): void {
    this.append(keyword);
  }

  public printDeclaration(
    _type: number,
    _internalTypeName: string | null,
    name: string,
    _descriptor: string | null,
  ): void {
    this.printText(name);
  }

  public printReference(
    _type: number,
    _internalTypeName: string | null,
    name: string,
    _descriptor: string | null,
    _ownerInternalName: string | null,
  ): void {
    this.printText(name);
  }

  public indent(): void {
    this.indentationCount = (this.indentationCount + 1) | 0;
  }

  public unindent(): void {
    if (this.indentationCount > 0) {
      this.indentationCount--;
    }
  }

  public startLine(lineNumber: number): void {
    this.printLineNumber(lineNumber);
    for (let index = 0; index < this.indentationCount; index++) {
      this.sb += PlainTextPrinter.TAB;
    }
  }

  public endLine(): void {
    this.sb += PlainTextPrinter.NEWLINE;
  }

  public extraLine(count: number): void {
    count |= 0;
    while (count-- > 0) {
      this.printLineNumber(0);
      this.sb += PlainTextPrinter.NEWLINE;
    }
  }

  public startMarker(_type: number): void {}

  public endMarker(_type: number): void {}

  protected append(value: unknown): void {
    this.sb += javaString(value);
  }

  protected printLineNumber(lineNumber: number): void {
    this.realLineNumber = (this.realLineNumber + 1) | 0;
    this.sb += "/*";

    if (this.formatWidth === null) {
      const error = new Error();
      error.name = "NullPointerException";
      throw error;
    }

    this.sb += String(this.realLineNumber).padStart(this.formatWidth, " ");
    this.sb += ":";
    this.sb += String(lineNumber | 0).padStart(this.formatWidth, " ");
    this.sb += " */ ";
  }
}
