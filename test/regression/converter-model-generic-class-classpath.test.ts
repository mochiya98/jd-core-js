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

function occurrenceCount(value: string, search: string): number {
  return value.split(search).length - 1;
}

test("GenericClass records only the two accepted inert-classpath allocation casts", () => {
  const internalName = "org/jd/core/test/GenericClass";
  const message = new Message();
  message.setHeader("mainInternalTypeName", internalName);
  message.setHeader("loader", new ZipFixtureLoader(fixturePath));

  new DeserializeClassFileProcessor().process(message);
  new ClassFileToJavaSyntaxProcessor().process(message);

  const compilationUnit = message.getBody<CompilationUnit>();
  assert.ok(compilationUnit instanceof CompilationUnit);
  const record = converterModelRecord(compilationUnit, internalName);

  assert.equal(
    occurrenceCount(
      record,
      "declarators=list1:0:ExpressionVariableInitializer,CastExpression,ClassFileNewExpression",
    ),
    1,
  );
  assert.equal(
    occurrenceCount(
      record,
      "statementNodes=Statements,ExpressionStatement,ClassFileSuperConstructorInvocationExpression,IntegerConstantExpression,ExpressionStatement,BinaryOperatorExpression,FieldReferenceExpression,ThisExpression,CastExpression,ClassFileNewExpression",
    ),
    1,
  );
});
