import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { CompilationUnit } from "../../src/org/jd/core/v1/model/javasyntax/CompilationUnit.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { ClassFileToJavaSyntaxProcessor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/ClassFileToJavaSyntaxProcessor.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RejectingLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

class RecordingMessage extends Message {
  public readonly events: string[] = [];

  public override getHeader<T>(name: string): T | null;
  public override getHeader<T>(name: string, defaultValue: T): T;
  public override getHeader<T>(name: string, defaultValue?: T): T | null {
    this.events.push(`getHeader:${name}`);
    return arguments.length >= 2
      ? super.getHeader(name, defaultValue as T)
      : super.getHeader<T>(name);
  }

  public override setHeader(name: string, value: unknown): void {
    this.events.push(`setHeader:${name}:${value?.constructor.name ?? "null"}`);
    super.setHeader(name, value);
  }

  public override getBody<T>(): T | null {
    this.events.push(`getBody:${this.body?.constructor.name ?? "null"}`);
    return super.getBody<T>();
  }

  public override setBody(body: unknown): void {
    this.events.push(`setBody:${body?.constructor.name ?? "null"}`);
    super.setBody(body);
  }
}

class ThrowingGetMap extends Map<string, unknown> {
  public override get(_key: string): unknown {
    const error = new Error();
    error.name = "LookupException";
    throw error;
  }
}

class ThrowingSetMap extends Map<string, unknown> {
  public attemptedValue: unknown = null;

  public override set(key: string, value: unknown): this {
    this.attemptedValue = value;
    const error = new Error(`set:${key}`);
    error.name = "InsertionException";
    throw error;
  }
}

function classFile(): ClassFile {
  return new ClassFile(
    52,
    3,
    0,
    "example/Basic",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
}

function message(
  configuration: Map<string, unknown> | null,
  existingTypeMaker: TypeMaker | null = null,
): RecordingMessage {
  const result = new RecordingMessage(classFile());
  result.setHeader("loader", new RejectingLoader());
  if (configuration !== null) {
    result.setHeader("configuration", configuration);
  }
  if (existingTypeMaker !== null) {
    result.setHeader("typeMaker", existingTypeMaker);
  }
  result.events.length = 0;
  return result;
}

test("ClassFileToJavaSyntaxProcessor creates and replaces typeMaker when configuration is absent", () => {
  const previous = new TypeMaker(new RejectingLoader());
  const input = message(null, previous);

  new ClassFileToJavaSyntaxProcessor().process(input);

  const typeMaker = input.getHeader<TypeMaker>("typeMaker");
  assert.ok(typeMaker instanceof TypeMaker);
  assert.notEqual(typeMaker, previous);
  assert.ok(input.getBody() instanceof CompilationUnit);
});

test("ClassFileToJavaSyntaxProcessor mutates the caller map or reuses its valid typeMaker", () => {
  const emptyConfiguration = new Map<string, unknown>();
  const first = message(emptyConfiguration);
  new ClassFileToJavaSyntaxProcessor().process(first);
  const created = first.getHeader<TypeMaker>("typeMaker");
  assert.ok(created instanceof TypeMaker);
  assert.equal(emptyConfiguration.get("typeMaker"), created);

  const reusable = new TypeMaker(new RejectingLoader());
  const configured = new Map<string, unknown>([["typeMaker", reusable]]);
  const second = message(configured);
  new ClassFileToJavaSyntaxProcessor().process(second);
  assert.equal(second.getHeader("typeMaker"), reusable);
  assert.equal(configured.get("typeMaker"), reusable);
});

test("ClassFileToJavaSyntaxProcessor catches invalid entries and lookup failures without mutating configuration", () => {
  const invalid = { marker: "invalid" };
  const invalidConfiguration = new Map<string, unknown>([["typeMaker", invalid]]);
  const first = message(invalidConfiguration);
  new ClassFileToJavaSyntaxProcessor().process(first);
  assert.ok(first.getHeader("typeMaker") instanceof TypeMaker);
  assert.equal(invalidConfiguration.get("typeMaker"), invalid);

  const throwingConfiguration = new ThrowingGetMap();
  const second = message(throwingConfiguration);
  new ClassFileToJavaSyntaxProcessor().process(second);
  assert.ok(second.getHeader("typeMaker") instanceof TypeMaker);
});

test("ClassFileToJavaSyntaxProcessor retains the pre-insertion TypeMaker when configuration insertion throws", () => {
  const configuration = new ThrowingSetMap();
  const input = message(configuration);

  new ClassFileToJavaSyntaxProcessor().process(input);

  const header = input.getHeader<TypeMaker>("typeMaker");
  assert.ok(header instanceof TypeMaker);
  assert.equal(header, configuration.attemptedValue);
  assert.equal(configuration.size, 0);
});

test("ClassFileToJavaSyntaxProcessor rejects a non-Map configuration before replacing the header", () => {
  const previous = new TypeMaker(new RejectingLoader());
  const input = message(null, previous);
  input.setHeader("configuration", {});
  input.events.length = 0;

  assert.throws(
    () => new ClassFileToJavaSyntaxProcessor().process(input),
    (error: unknown) => error instanceof Error && error.name === "ClassCastException",
  );
  assert.equal(input.getHeader("typeMaker"), previous);
});

test("ClassFileToJavaSyntaxProcessor runs conversion before update and exposes the converted body", () => {
  const input = message(null);

  new ClassFileToJavaSyntaxProcessor().process(input);

  assert.deepEqual(input.events.slice(0, 10), [
    "getHeader:loader",
    "getHeader:configuration",
    "setHeader:typeMaker:TypeMaker",
    "getHeader:typeMaker",
    "getBody:ClassFile",
    "setHeader:majorVersion:Number",
    "setHeader:minorVersion:Number",
    "setBody:CompilationUnit",
    "getHeader:typeMaker",
    "getBody:CompilationUnit",
  ]);
});

test("ClassFileToJavaSyntaxProcessor does not begin update when conversion fails", () => {
  const input = new RecordingMessage(null);
  input.setHeader("loader", new RejectingLoader());
  input.events.length = 0;

  assert.throws(() => new ClassFileToJavaSyntaxProcessor().process(input));
  assert.deepEqual(input.events, [
    "getHeader:loader",
    "getHeader:configuration",
    "setHeader:typeMaker:TypeMaker",
    "getHeader:typeMaker",
    "getBody:null",
  ]);
});
