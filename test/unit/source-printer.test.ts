import assert from "node:assert/strict";
import test from "node:test";

import { PrinterDeclarationType, PrinterMarkerType } from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { SourcePrinter } from "../support/SourcePrinter.ts";

test("SourcePrinter matches the upstream README Printer example", () => {
  const printer = new SourcePrinter();

  printer.start(99, 61, 0);
  printer.printText("text|");
  printer.printNumericConstant("12|");
  printer.printStringConstant('"value"|', "ignored/Owner");
  printer.printKeyword("class|");
  printer.printDeclaration(
    PrinterDeclarationType.TYPE,
    "ignored/Type",
    "Declaration|",
    "LIgnored;",
  );
  printer.printReference(
    PrinterDeclarationType.METHOD,
    "ignored/Type",
    "reference|",
    "()V",
    "ignored/Owner",
  );
  printer.startMarker(PrinterMarkerType.COMMENT);
  printer.endMarker(PrinterMarkerType.COMMENT);
  printer.end();

  assert.equal(
    printer.toString(),
    'text|12|"value"|class|Declaration|reference|',
  );
});

test("SourcePrinter preserves README null and indentation behavior", () => {
  const printer = new SourcePrinter();

  printer.printText(null);
  printer.printNumericConstant(null);
  printer.printStringConstant(null, null);
  printer.printKeyword(null);
  printer.printDeclaration(0, null, null, null);
  printer.printReference(0, null, null, null, null);
  printer.endLine();

  printer.unindent();
  printer.indent();
  printer.startLine(123);
  printer.printText("zero");
  printer.endLine();

  printer.indent();
  printer.start(0, 0, 0);
  printer.startLine(0);
  printer.printText("one");
  printer.endLine();
  printer.extraLine(2);
  printer.extraLine(0);
  printer.extraLine(-1);

  assert.equal(
    printer.toString(),
    "nullnullnullnullnullnull\nzero\n  one\n\n\n",
  );
});
