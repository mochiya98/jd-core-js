import type { Printer } from "../../src/org/jd/core/v1/api/printer/Printer.ts";

export interface PrinterCall {
  readonly method: string;
  readonly arguments: readonly unknown[];
}

/** Printer test double that records the exact call sequence. */
export class RecordingPrinter implements Printer {
  public readonly calls: PrinterCall[] = [];

  private record(method: string, ...arguments_: unknown[]): void {
    this.calls.push({ method, arguments: arguments_ });
  }

  public start(maxLineNumber: number, majorVersion: number, minorVersion: number): void {
    this.record("start", maxLineNumber, majorVersion, minorVersion);
  }

  public end(): void {
    this.record("end");
  }

  public printText(text: string | null): void {
    this.record("printText", text);
  }

  public printNumericConstant(constant: string | null): void {
    this.record("printNumericConstant", constant);
  }

  public printStringConstant(
    constant: string | null,
    ownerInternalName: string | null,
  ): void {
    this.record("printStringConstant", constant, ownerInternalName);
  }

  public printKeyword(keyword: string | null): void {
    this.record("printKeyword", keyword);
  }

  public printDeclaration(
    type: number,
    internalTypeName: string | null,
    name: string | null,
    descriptor: string | null,
  ): void {
    this.record("printDeclaration", type, internalTypeName, name, descriptor);
  }

  public printReference(
    type: number,
    internalTypeName: string | null,
    name: string | null,
    descriptor: string | null,
    ownerInternalName: string | null,
  ): void {
    this.record(
      "printReference",
      type,
      internalTypeName,
      name,
      descriptor,
      ownerInternalName,
    );
  }

  public indent(): void {
    this.record("indent");
  }

  public unindent(): void {
    this.record("unindent");
  }

  public startLine(lineNumber: number): void {
    this.record("startLine", lineNumber);
  }

  public endLine(): void {
    this.record("endLine");
  }

  public extraLine(count: number): void {
    this.record("extraLine", count);
  }

  public startMarker(type: number): void {
    this.record("startMarker", type);
  }

  public endMarker(type: number): void {
    this.record("endMarker", type);
  }
}
