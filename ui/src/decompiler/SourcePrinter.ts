import {
  PrinterDeclarationType,
  PrinterMarkerType,
  type Printer,
} from "jd-core-typescript-port";

import {
  classLocationKey,
  constructorLocationKey,
  fieldLocationKey,
  methodLocationKey,
} from "./SourceLocations.js";

function javaString(value: string | null): string {
  return value === null ? "null" : value;
}

export interface DecompiledSource {
  readonly source: string;
  readonly locations: Readonly<Record<string, number>>;
  readonly folds: readonly SourceFold[];
}

export interface SourceFold {
  readonly startLine: number;
  readonly endLine: number;
}

export interface SourcePrinterOptions {
  readonly escapeUnicodeCharacters?: boolean;
  readonly realignLineNumbers?: boolean;
}

/** JD-GUI-compatible source printer used by the browser editor. */
export class SourcePrinter implements Printer {
  private static readonly TAB = "  ";
  private static readonly NEWLINE = "\n";

  private indentationCount = 0;
  private output = "";
  private outputLine = 1;
  private readonly locations = new Map<string, number>();
  private readonly foldStartLines: number[] = [];
  private readonly folds: SourceFold[] = [];
  private commentMarkerDepth = 0;
  private escapeUnicodeCharacters: boolean;
  private realignLineNumbers: boolean;
  private majorVersion = 0;
  private minorVersion = 0;

  public constructor(options: SourcePrinterOptions = {}) {
    this.escapeUnicodeCharacters = options.escapeUnicodeCharacters ?? false;
    this.realignLineNumbers = options.realignLineNumbers ?? false;
  }

  public setUnicodeEscape(unicodeEscape: boolean): void {
    this.escapeUnicodeCharacters = unicodeEscape;
  }

  public setRealignmentLineNumber(realignmentLineNumber: boolean): void {
    this.realignLineNumbers = realignmentLineNumber;
  }

  public getMajorVersion(): number {
    return this.majorVersion;
  }

  public getMinorVersion(): number {
    return this.minorVersion;
  }

  public toString(): string {
    return this.output;
  }

  public toResult(): DecompiledSource {
    return {
      source: this.output,
      locations: Object.fromEntries(this.locations),
      folds: [...this.folds].sort(
        (left, right) =>
          left.startLine - right.startLine || right.endLine - left.endLine,
      ),
    };
  }

  public start(
    _maxLineNumber: number,
    majorVersion: number,
    minorVersion: number,
  ): void {
    this.output = "";
    this.outputLine = 1;
    this.locations.clear();
    this.foldStartLines.length = 0;
    this.folds.length = 0;
    this.commentMarkerDepth = 0;
    this.indentationCount = 0;
    this.majorVersion = majorVersion | 0;
    this.minorVersion = minorVersion | 0;
  }

  public end(): void {}

  public printText(text: string | null): void {
    if (this.commentMarkerDepth === 0) {
      if (text === "{") {
        this.foldStartLines.push(this.outputLine);
      } else if (text === "}") {
        const startLine = this.foldStartLines.pop();
        if (startLine !== undefined && this.outputLine > startLine) {
          this.folds.push({ startLine, endLine: this.outputLine });
        }
      }
    }
    this.escape(text);
  }

  public printNumericConstant(constant: string | null): void {
    this.escape(constant);
  }

  public printStringConstant(
    constant: string | null,
    _ownerInternalName: string | null,
  ): void {
    this.escape(constant);
  }

  public printKeyword(keyword: string | null): void {
    this.append(javaString(keyword));
  }

  public printDeclaration(
    type: number,
    internalTypeName: string | null,
    name: string | null,
    descriptor: string | null,
  ): void {
    const normalizedInternalTypeName = javaString(internalTypeName);
    const normalizedName = javaString(name);
    const normalizedDescriptor = javaString(descriptor);

    if (type === PrinterDeclarationType.TYPE) {
      this.recordLocation(classLocationKey(normalizedInternalTypeName));
    } else if (type === PrinterDeclarationType.FIELD) {
      this.recordLocation(
        fieldLocationKey(
          normalizedInternalTypeName,
          normalizedName,
          normalizedDescriptor,
        ),
      );
    } else if (type === PrinterDeclarationType.CONSTRUCTOR) {
      this.recordLocation(
        constructorLocationKey(
          normalizedInternalTypeName,
          normalizedDescriptor,
        ),
      );
    } else if (type === PrinterDeclarationType.METHOD) {
      this.recordLocation(
        methodLocationKey(
          normalizedInternalTypeName,
          normalizedName,
          normalizedDescriptor,
        ),
      );
    }

    this.escape(normalizedName);
  }

  public printReference(
    _type: number,
    _internalTypeName: string | null,
    name: string | null,
    _descriptor: string | null,
    _ownerInternalName: string | null,
  ): void {
    this.escape(name);
  }

  public indent(): void {
    this.indentationCount = (this.indentationCount + 1) | 0;
  }

  public unindent(): void {
    if (this.indentationCount > 0) {
      this.indentationCount--;
    }
  }

  public startLine(_lineNumber: number): void {
    this.append(
      SourcePrinter.TAB.repeat(Math.max(0, this.indentationCount)),
    );
  }

  public endLine(): void {
    this.append(SourcePrinter.NEWLINE);
  }

  public extraLine(count: number): void {
    if (!this.realignLineNumbers) {
      return;
    }

    count |= 0;
    while (count-- > 0) {
      this.append(SourcePrinter.NEWLINE);
    }
  }

  public startMarker(type: number): void {
    if (
      type === PrinterMarkerType.COMMENT ||
      type === PrinterMarkerType.JAVADOC
    ) {
      this.commentMarkerDepth++;
    }
  }

  public endMarker(type: number): void {
    if (
      (type === PrinterMarkerType.COMMENT ||
        type === PrinterMarkerType.JAVADOC) &&
      this.commentMarkerDepth > 0
    ) {
      this.commentMarkerDepth--;
    }
  }

  private recordLocation(key: string): void {
    if (!this.locations.has(key)) {
      this.locations.set(key, this.outputLine);
    }
  }

  private append(value: string): void {
    this.output += value;
    for (const character of value) {
      if (character === "\n") {
        this.outputLine++;
      }
    }
  }

  private escape(value: string | null): void {
    if (!this.escapeUnicodeCharacters || value === null) {
      this.append(javaString(value));
      return;
    }

    let escaped = "";
    for (let index = 0; index < value.length; index++) {
      const codeUnit = value.charCodeAt(index);

      if (codeUnit === 9) {
        escaped += "\t";
      } else if (codeUnit < 32) {
        escaped += `\\0${String.fromCharCode(48 + (codeUnit >> 3))}${String.fromCharCode(48 + (codeUnit & 7))}`;
      } else if (codeUnit > 127) {
        escaped += `\\u${codeUnit.toString(16).toUpperCase().padStart(4, "0")}`;
      } else {
        escaped += String.fromCharCode(codeUnit);
      }
    }

    this.append(escaped);
  }
}
