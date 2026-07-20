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

test("loop model records use Java nested-class simple names", () => {
  const whileRecord = observe("org/jd/core/test/While");
  const doWhileRecord = observe("org/jd/core/test/DoWhile");

  assert.equal(occurrenceCount(whileRecord, "CatchClause"), 4);
  assert.equal(occurrenceCount(doWhileRecord, "CatchClause"), 2);
  assert.equal(occurrenceCount(whileRecord, "LabelBlock"), 18);
  assert.equal(occurrenceCount(whileRecord, "ExpressionLabel"), 18);
  assert.ok(!whileRecord.includes("ClassFileTryStatementCatchClause"));
  assert.ok(!doWhileRecord.includes("ClassFileTryStatementCatchClause"));
  assert.ok(!whileRecord.includes("SwitchStatementLabelBlock"));
  assert.ok(!whileRecord.includes("SwitchStatementExpressionLabel"));
});
