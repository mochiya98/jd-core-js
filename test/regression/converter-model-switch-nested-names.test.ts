import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { CompilationUnit } from "../../src/org/jd/core/v1/model/javasyntax/CompilationUnit.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { ClassFileToJavaSyntaxProcessor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/ClassFileToJavaSyntaxProcessor.ts";
import { DeserializeClassFileProcessor } from "../../src/org/jd/core/v1/service/deserializer/classfile/DeserializeClassFileProcessor.ts";
import { converterModelRecord } from "../support/converterModelRecord.ts";
import { ZipFixtureLoader } from "../support/ZipFixtureLoader.ts";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const fixturePath = join(
  projectRoot,
  "test/fixtures/data-java-jdk-1.7.0.zip",
);

function observe(internalName: string): string {
  const message = new Message();
  message.setHeader("mainInternalTypeName", internalName);
  message.setHeader("loader", new ZipFixtureLoader(fixturePath));
  new DeserializeClassFileProcessor().process(message);
  new ClassFileToJavaSyntaxProcessor().process(message);
  const compilationUnit = message.getBody<CompilationUnit>();
  assert.ok(compilationUnit instanceof CompilationUnit);
  return converterModelRecord(compilationUnit, internalName);
}

function occurrenceCount(value: string, search: string): number {
  return value.split(search).length - 1;
}

test("switch model records use Java nested-class simple names", () => {
  const switchRecord = observe("org/jd/core/test/Switch");
  const advancedRecord = observe("org/jd/core/test/AdvancedSwitch");

  assert.equal(occurrenceCount(switchRecord, "DefaultLabel"), 20);
  assert.equal(occurrenceCount(switchRecord, "MultiLabelsBlock"), 4);
  assert.equal(occurrenceCount(advancedRecord, "DefaultLabel"), 8);
  assert.equal(occurrenceCount(advancedRecord, "MultiLabelsBlock"), 4);
  assert.ok(!switchRecord.includes("SwitchStatementDefaultLabel"));
  assert.ok(!switchRecord.includes("SwitchStatementMultiLabelsBlock"));
  assert.ok(!advancedRecord.includes("SwitchStatementDefaultLabel"));
  assert.ok(!advancedRecord.includes("SwitchStatementMultiLabelsBlock"));
});
