/** Port of org.jd.core.v1.api.printer.Printer. */
export const PrinterDeclarationType = {
  TYPE: 1,
  FIELD: 2,
  METHOD: 3,
  CONSTRUCTOR: 4,
  PACKAGE: 5,
  MODULE: 6,
} as const;

export type PrinterDeclarationType =
  (typeof PrinterDeclarationType)[keyof typeof PrinterDeclarationType];

export const PrinterMarkerType = {
  COMMENT: 1,
  JAVADOC: 2,
  ERROR: 3,
  IMPORT_STATEMENTS: 4,
} as const;

export type PrinterMarkerType =
  (typeof PrinterMarkerType)[keyof typeof PrinterMarkerType];

export const UNKNOWN_LINE_NUMBER = 0;

export interface Printer {
  start(maxLineNumber: number, majorVersion: number, minorVersion: number): void;
  end(): void;

  printText(text: string | null): void;
  printNumericConstant(constant: string | null): void;
  printStringConstant(
    constant: string | null,
    ownerInternalName: string | null,
  ): void;
  printKeyword(keyword: string | null): void;

  printDeclaration(
    type: number,
    internalTypeName: string | null,
    name: string | null,
    descriptor: string | null,
  ): void;

  printReference(
    type: number,
    internalTypeName: string | null,
    name: string | null,
    descriptor: string | null,
    ownerInternalName: string | null,
  ): void;

  indent(): void;
  unindent(): void;

  startLine(lineNumber: number): void;
  endLine(): void;
  extraLine(count: number): void;

  startMarker(type: number): void;
  endMarker(type: number): void;
}
