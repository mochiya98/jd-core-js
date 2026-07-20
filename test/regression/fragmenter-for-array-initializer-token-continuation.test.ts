import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { ClassFileToJavaSourceDecompiler } from "../../src/index.ts";
import { JavaLoopForFixtureLoader } from "../support/JavaLoopForFixtureLoader.ts";
import { PlainTextPrinter } from "../support/PlainTextPrinter.ts";

const fixturePath = fileURLToPath(
  new URL(
    "../../test/fixtures/data-java-jdk-1.7.0.zip",
    import.meta.url,
  ),
);

test("for declarations continue on the token list created by array initializers", () => {
  const printer = new PlainTextPrinter();
  new ClassFileToJavaSourceDecompiler().decompile(
    new JavaLoopForFixtureLoader(fixturePath),
    printer,
    "org/jd/core/test/For",
    new Map<string, unknown>([["realignLineNumbers", true]]),
  );
  const source = printer.toString();

  assert.ok(source.includes("for (int[] i = { 0 }; i.length < 10;);"));
  assert.ok(
    source.includes(
      "for (int[] i = { 0 }, j = i, k = j; i.length < 10;);",
    ),
  );
  assert.ok(source.includes("for (int i = 0, j[] = { 1 }; i < 10;);"));
  assert.equal(source.includes("for (int[] i = ; ;{ 0 }"), false);
});
