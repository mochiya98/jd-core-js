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

test("OuterClass records Java's nested enum-constant simple name", () => {
  const internalName = "org/jd/core/test/OuterClass";
  const message = new Message();
  message.setHeader("mainInternalTypeName", internalName);
  message.setHeader("loader", new ZipFixtureLoader(fixturePath));

  new DeserializeClassFileProcessor().process(message);
  new ClassFileToJavaSyntaxProcessor().process(message);

  const compilationUnit = message.getBody<CompilationUnit>();
  assert.ok(compilationUnit instanceof CompilationUnit);
  const record = converterModelRecord(compilationUnit, internalName);

  assert.equal(record.split("ClassFileConstant").length - 1, 3);
  assert.ok(!record.includes("ClassFileEnumDeclarationClassFileConstant"));
});
