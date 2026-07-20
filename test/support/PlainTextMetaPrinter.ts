import {
  PrinterDeclarationType,
  PrinterMarkerType,
} from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { PlainTextPrinter } from "./PlainTextPrinter.ts";

/** Test-only port of org.jd.core.v1.printer.PlainTextMetaPrinter. */
export class PlainTextMetaPrinter extends PlainTextPrinter {
  public constructor() {
    super();
  }

  public override printStringConstant(
    constant: string,
    ownerInternalName: string | null,
  ): void {
    this.append(constant);
    this.append("<META-STRING ownerInternalName='");
    this.append(ownerInternalName);
    this.append("'/>");
  }

  public override printDeclaration(
    type: number,
    internalTypeName: string | null,
    name: string,
    descriptor: string | null,
  ): void {
    this.append(name);
    this.append("<META-DECLARATION type='");
    this.printType(type);
    this.append("' internalName='");
    this.append(internalTypeName);
    this.append("' descriptor='");
    this.append(descriptor);
    this.append("'/>");
  }

  public override printReference(
    type: number,
    internalTypeName: string | null,
    name: string,
    descriptor: string | null,
    ownerInternalName: string | null,
  ): void {
    this.append(name);
    this.append("<META-REFERENCE type='");
    this.printType(type);
    this.append("' internalName='");
    this.append(internalTypeName === null ? "?" : internalTypeName);
    this.append("' descriptor='");
    this.append(descriptor);
    this.append("' ownerInternalName='");
    this.append(ownerInternalName);
    this.append("'/>");
  }

  public override startLine(lineNumber: number): void {
    this.printLineNumber(lineNumber);
    for (let index = 0; index < this.indentationCount; index++) {
      this.sb += PlainTextMetaPrinter.TAB;
    }
  }

  public override extraLine(count: number): void {
    this.append("<EXTRALINE>");
    count |= 0;
    while (count-- > 0) {
      this.printLineNumber(0);
      this.sb += PlainTextMetaPrinter.NEWLINE;
    }
    this.append("</EXTRALINE>");
  }

  public override startMarker(type: number): void {
    this.append("<MARKER type='");
    this.printMarker(type);
    this.append("'>");
  }

  public override endMarker(type: number): void {
    this.append("</MARKER type='");
    this.printMarker(type);
    this.append("'>");
  }

  protected printType(type: number): void {
    switch (type) {
      case PrinterDeclarationType.TYPE:
        this.append("TYPE");
        break;
      case PrinterDeclarationType.FIELD:
        this.append("FIELD");
        break;
      case PrinterDeclarationType.METHOD:
        this.append("METHOD");
        break;
      case PrinterDeclarationType.CONSTRUCTOR:
        this.append("CONSTRUCTOR");
        break;
      case PrinterDeclarationType.PACKAGE:
        this.append("PACKAGE");
        break;
      case PrinterDeclarationType.MODULE:
        this.append("MODULE");
        break;
    }
  }

  protected printMarker(type: number): void {
    switch (type) {
      case PrinterMarkerType.COMMENT:
        this.append("COMMENT");
        break;
      case PrinterMarkerType.JAVADOC:
        this.append("JAVADOC");
        break;
      case PrinterMarkerType.ERROR:
        this.append("ERROR");
        break;
      case PrinterMarkerType.IMPORT_STATEMENTS:
        this.append("IMPORT_STATEMENTS");
        break;
    }
  }
}
