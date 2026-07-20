import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { ClassFileToJavaSourceDecompiler } from "../../src/index.ts";
import { GenericClassFixtureLoader } from "../support/GenericClassFixtureLoader.ts";
import { SourcePrinter } from "../support/SourcePrinter.ts";
import { ZipFixtureLoader } from "../support/ZipFixtureLoader.ts";

const fixturePath = fileURLToPath(
  new URL(
    "../../test/fixtures/data-java-jdk-1.7.0.zip",
    import.meta.url,
  ),
);

test("GenericClass parity metadata preserves generic ArrayList assignments and local variables", () => {
  const printer = new SourcePrinter();
  new ClassFileToJavaSourceDecompiler().decompile(
    new GenericClassFixtureLoader(fixturePath),
    printer,
    "org/jd/core/test/GenericClass",
  );
  const source = printer.toString();

  assert.ok(
    source.includes(
      "public List<List<? extends GenericClass>> list1 = new ArrayList<>();",
    ),
  );
  assert.ok(
    source.includes("this.list2 = new ArrayList<>();"),
  );
  assert.ok(
    source.includes("List<String> as = new ArrayList<>(i + 1);"),
  );
  assert.ok(
    source.includes("List<Double> l = new ArrayList<>(k + 3);"),
  );
  assert.equal(source.includes(")new ArrayList()"), false);
  assert.equal(source.includes("ArrayList arrayList1"), false);
  assert.equal(source.includes("ArrayList arrayList2"), false);
});

test("E2E-009B corpus keeps the GenericClass classpath substitute explicit", () => {
  const barePrinter = new SourcePrinter();
  new ClassFileToJavaSourceDecompiler().decompile(
    new ZipFixtureLoader(fixturePath),
    barePrinter,
    "org/jd/core/test/GenericClass",
  );
  const bareSource = barePrinter.toString();

  assert.ok(
    bareSource.includes(
      "public List<List<? extends GenericClass>> list1 = (List<List<? extends GenericClass>>)new ArrayList();",
    ),
  );
  assert.ok(bareSource.includes("ArrayList arrayList1 = new ArrayList(i + 1);"));
  assert.ok(bareSource.includes("ArrayList arrayList2 = new ArrayList(k + 3);"));
});
