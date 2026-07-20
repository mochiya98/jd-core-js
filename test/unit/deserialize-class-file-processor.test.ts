import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { DeserializeClassFileProcessor } from "../../src/org/jd/core/v1/service/deserializer/classfile/DeserializeClassFileProcessor.ts";

class RecordingMessage extends Message {
  public readonly lookups: string[] = [];

  public override getHeader<T>(name: string): T | null;
  public override getHeader<T>(name: string, defaultValue: T): T;
  public override getHeader<T>(name: string, defaultValue?: T): T | null {
    this.lookups.push(name);

    if (arguments.length >= 2) {
      return super.getHeader(name, defaultValue as T);
    }

    return super.getHeader<T>(name);
  }
}

class RecordingProcessor extends DeserializeClassFileProcessor {
  public calls = 0;
  public loader: Loader | null = null;
  public internalTypeName: string | null = null;
  public failure: Error | null = null;

  private readonly result: ClassFile;

  public constructor(result: ClassFile) {
    super();
    this.result = result;
  }

  public override loadClassFile(
    loader: Loader,
    internalTypeName: string,
  ): ClassFile {
    this.calls++;
    this.loader = loader;
    this.internalTypeName = internalTypeName;

    if (this.failure !== null) {
      throw this.failure;
    }

    return this.result;
  }
}

const unusedLoader: Loader = {
  canLoad(): boolean {
    assert.fail("stub processor must bypass loader behavior");
  },
  load(): Uint8Array | null {
    assert.fail("stub processor must bypass loader behavior");
  },
};

test("processor reads headers in Java order and replaces the body with the returned identity", () => {
  const initialBody = { initial: true };
  const result = new ClassFile(
    61,
    0,
    0,
    "pkg/Main",
    null,
    null,
    null,
    null,
    null,
  );
  const message = new RecordingMessage(initialBody);
  message.setHeader("loader", unusedLoader);
  message.setHeader("mainInternalTypeName", "pkg/Main");
  const processor = new RecordingProcessor(result);

  const returnValue = processor.process(message);

  assert.equal(returnValue, undefined);
  assert.deepEqual(message.lookups, ["loader", "mainInternalTypeName"]);
  assert.equal(processor.calls, 1);
  assert.equal(processor.loader, unusedLoader);
  assert.equal(processor.internalTypeName, "pkg/Main");
  assert.equal(message.getBody(), result);
});

test("processor forwards absent headers without validation", () => {
  const result = new ClassFile(
    61,
    0,
    0,
    "pkg/AbsentHeaders",
    null,
    null,
    null,
    null,
    null,
  );
  const message = new RecordingMessage();
  const processor = new RecordingProcessor(result);

  processor.process(message);

  assert.deepEqual(message.lookups, ["loader", "mainInternalTypeName"]);
  assert.equal(processor.calls, 1);
  assert.equal(processor.loader, null);
  assert.equal(processor.internalTypeName, null);
  assert.equal(message.getBody(), result);
});

test("processor propagates deserializer failures and leaves the prior body unchanged", () => {
  const initialBody = { initial: true };
  const result = new ClassFile(
    61,
    0,
    0,
    "pkg/Main",
    null,
    null,
    null,
    null,
    null,
  );
  const failure = new Error("boom");
  failure.name = "LoaderException";
  const message = new RecordingMessage(initialBody);
  message.setHeader("loader", unusedLoader);
  message.setHeader("mainInternalTypeName", "pkg/Main");
  const processor = new RecordingProcessor(result);
  processor.failure = failure;

  assert.throws(
    () => processor.process(message),
    (error: unknown) => error === failure,
  );
  assert.deepEqual(message.lookups, ["loader", "mainInternalTypeName"]);
  assert.equal(processor.calls, 1);
  assert.equal(message.getBody(), initialBody);
});
