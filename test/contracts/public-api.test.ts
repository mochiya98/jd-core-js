import assert from "node:assert/strict";
import test from "node:test";

import { LoaderException } from "../../src/org/jd/core/v1/api/loader/LoaderException.ts";
import {
  PrinterDeclarationType,
  PrinterMarkerType,
  UNKNOWN_LINE_NUMBER,
} from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";
import { RecordingPrinter } from "../support/RecordingPrinter.ts";

test("printer constants retain the Java API values", () => {
  assert.deepEqual(PrinterDeclarationType, {
    TYPE: 1,
    FIELD: 2,
    METHOD: 3,
    CONSTRUCTOR: 4,
    PACKAGE: 5,
    MODULE: 6,
  });

  assert.deepEqual(PrinterMarkerType, {
    COMMENT: 1,
    JAVADOC: 2,
    ERROR: 3,
    IMPORT_STATEMENTS: 4,
  });

  assert.equal(UNKNOWN_LINE_NUMBER, 0);
});

test("MemoryLoader follows Loader missing-class semantics", () => {
  const bytes = new Uint8Array([0xca, 0xfe, 0xba, 0xbe]);
  const loader = new MemoryLoader(new Map([["example/Test", bytes]]));

  assert.equal(loader.canLoad("example/Test"), true);
  assert.equal(loader.canLoad("example/Missing"), false);
  assert.equal(loader.load("example/Test"), bytes);
  assert.equal(loader.load("example/Missing"), null);
});

test("RecordingPrinter records calls without adding formatting behavior", () => {
  const printer = new RecordingPrinter();

  printer.start(12, 52, 0);
  printer.printKeyword("class");
  printer.end();

  assert.deepEqual(printer.calls, [
    { method: "start", arguments: [12, 52, 0] },
    { method: "printKeyword", arguments: ["class"] },
    { method: "end", arguments: [] },
  ]);
});

test("LoaderException preserves Java-style message and cause constructors", () => {
  const messageError = new LoaderException("Could not load class");
  const cause = new Error("I/O failure");
  const causeError = new LoaderException(cause);

  assert.equal(messageError.name, "LoaderException");
  assert.equal(messageError.message, "Could not load class");
  assert.equal(causeError.name, "LoaderException");
  assert.equal(causeError.message, "Error: I/O failure");
  assert.equal(causeError.cause, cause);
  assert.equal(causeError instanceof Error, true);
});
