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

test("For records only the three accepted inert-classpath casts", () => {
  const internalName = "org/jd/core/test/For";
  const message = new Message();
  message.setHeader("mainInternalTypeName", internalName);
  message.setHeader("loader", new ZipFixtureLoader(fixturePath));
  new DeserializeClassFileProcessor().process(message);
  new ClassFileToJavaSyntaxProcessor().process(message);
  const compilationUnit = message.getBody<CompilationUnit>();
  assert.ok(compilationUnit instanceof CompilationUnit);
  const record = converterModelRecord(compilationUnit, internalName);

  assert.equal(occurrenceCount(record, "CastExpression"), 6);
  assert.equal(
    occurrenceCount(
      record,
      "ExpressionVariableInitializer,ClassFileMethodInvocationExpression,ClassFileMethodInvocationExpression,ObjectTypeReferenceExpression,CastExpression,ClassFileMethodInvocationExpression,ClassFileMethodInvocationExpression,ThisExpression",
    ),
    2,
  );
  assert.equal(
    occurrenceCount(
      record,
      "Statements,LocalVariableDeclarationStatement,LocalVariableDeclarationStatement,ClassFileLocalVariableDeclarator,ExpressionVariableInitializer,CastExpression,ClassFileMethodInvocationExpression,ClassFileLocalVariableReferenceExpression,ExpressionStatement",
    ),
    2,
  );
  assert.equal(
    occurrenceCount(
      record,
      "Expressions,Statements,LocalVariableDeclarationStatement,LocalVariableDeclarationStatement,ClassFileLocalVariableDeclarator,ExpressionVariableInitializer,CastExpression,ClassFileMethodInvocationExpression,ClassFileLocalVariableReferenceExpression,IfStatement",
    ),
    2,
  );
});
