import assert from "node:assert/strict";
import test from "node:test";

import {
  ClassFileToJavaSourceDecompiler as PublicClassFileToJavaSourceDecompiler,
} from "../../src/index.ts";
import { ClassFileToJavaSourceDecompiler } from "../../src/org/jd/core/v1/ClassFileToJavaSourceDecompiler.ts";
import type {
  Decompiler,
  DecompilerConfiguration,
} from "../../src/org/jd/core/v1/api/Decompiler.ts";
import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { Printer } from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { ClassFileToJavaSyntaxProcessor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/ClassFileToJavaSyntaxProcessor.ts";
import { DeserializeClassFileProcessor } from "../../src/org/jd/core/v1/service/deserializer/classfile/DeserializeClassFileProcessor.ts";
import { JavaSyntaxToJavaFragmentProcessor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/JavaSyntaxToJavaFragmentProcessor.ts";
import { LayoutFragmentProcessor } from "../../src/org/jd/core/v1/service/layouter/LayoutFragmentProcessor.ts";
import { JavaFragmentToTokenProcessor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/JavaFragmentToTokenProcessor.ts";
import { WriteTokenProcessor } from "../../src/org/jd/core/v1/service/writer/WriteTokenProcessor.ts";

class StubLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

class StubPrinter implements Printer {
  public start(_maxLineNumber: number, _majorVersion: number, _minorVersion: number): void {}
  public end(): void {}
  public printText(_text: string | null): void {}
  public printNumericConstant(_constant: string | null): void {}
  public printStringConstant(
    _constant: string | null,
    _ownerInternalName: string | null,
  ): void {}
  public printKeyword(_keyword: string | null): void {}
  public printDeclaration(
    _type: number,
    _internalTypeName: string | null,
    _name: string | null,
    _descriptor: string | null,
  ): void {}
  public printReference(
    _type: number,
    _internalTypeName: string | null,
    _name: string | null,
    _descriptor: string | null,
    _ownerInternalName: string | null,
  ): void {}
  public indent(): void {}
  public unindent(): void {}
  public startLine(_lineNumber: number): void {}
  public endLine(): void {}
  public extraLine(_count: number): void {}
  public startMarker(_type: number): void {}
  public endMarker(_type: number): void {}
}

function headers(message: Message): Map<string, unknown> {
  const value = Reflect.get(message, "headers");
  assert.ok(value instanceof Map);
  return value as Map<string, unknown>;
}

class CapturingDecompiler extends ClassFileToJavaSourceDecompiler {
  public capturedMessage: Message | null = null;
  public hookCalls = 0;

  protected override decompileMessage(message: Message): void {
    this.hookCalls += 1;
    this.capturedMessage = message;
  }
}

interface StageRecorder {
  readonly expectedMessage: Message;
  readonly events: string[];
  readonly failureStage: string | null;
  readonly failure: Error;
}

function recordStage(
  recorder: StageRecorder,
  stage: string,
  message: Message,
): void {
  recorder.events.push(`${stage}:${String(message === recorder.expectedMessage)}`);
  if (stage === recorder.failureStage) {
    throw recorder.failure;
  }
}

function recordingDeserializer(recorder: StageRecorder): DeserializeClassFileProcessor {
  return new (class extends DeserializeClassFileProcessor {
    public override process(message: Message): void {
      recordStage(recorder, "deserializer", message);
    }
  })();
}

function recordingConverter(recorder: StageRecorder): ClassFileToJavaSyntaxProcessor {
  return new (class extends ClassFileToJavaSyntaxProcessor {
    public override process(message: Message): void {
      recordStage(recorder, "converter", message);
    }
  })();
}

function recordingFragmenter(recorder: StageRecorder): JavaSyntaxToJavaFragmentProcessor {
  return new (class extends JavaSyntaxToJavaFragmentProcessor {
    public override process(message: Message): void {
      recordStage(recorder, "fragmenter", message);
    }
  })();
}

function recordingLayouter(recorder: StageRecorder): LayoutFragmentProcessor {
  return new (class extends LayoutFragmentProcessor {
    public override process(message: Message): void {
      recordStage(recorder, "layouter", message);
    }
  })();
}

function recordingTokenizer(recorder: StageRecorder): JavaFragmentToTokenProcessor {
  return new (class extends JavaFragmentToTokenProcessor {
    public override process(message: Message): void {
      recordStage(recorder, "tokenizer", message);
    }
  })();
}

function recordingWriter(recorder: StageRecorder): WriteTokenProcessor {
  return new (class extends WriteTokenProcessor {
    public override process(message: Message): void {
      recordStage(recorder, "writer", message);
    }
  })();
}

class PipelineDecompiler extends ClassFileToJavaSourceDecompiler {
  public defaultProcessorNames(): string[] {
    return [
      this.deserializer.constructor.name,
      this.converter.constructor.name,
      this.fragmenter.constructor.name,
      this.layouter.constructor.name,
      this.tokenizer.constructor.name,
      this.writer.constructor.name,
    ];
  }

  public install(recorder: StageRecorder): void {
    this.deserializer = recordingDeserializer(recorder);
    this.converter = recordingConverter(recorder);
    this.fragmenter = recordingFragmenter(recorder);
    this.layouter = recordingLayouter(recorder);
    this.tokenizer = recordingTokenizer(recorder);
    this.writer = recordingWriter(recorder);
  }

  public run(message: Message): void {
    this.decompileMessage(message);
  }
}

test("ClassFileToJavaSourceDecompiler is the public Decompiler implementation", () => {
  const decompiler: Decompiler = new ClassFileToJavaSourceDecompiler();

  assert.ok(decompiler instanceof ClassFileToJavaSourceDecompiler);
  assert.equal(PublicClassFileToJavaSourceDecompiler, ClassFileToJavaSourceDecompiler);
  const processorNames = [
    "deserializer",
    "converter",
    "fragmenter",
    "layouter",
    "tokenizer",
    "writer",
  ];
  assert.deepEqual(Object.keys(decompiler).slice(0, 6), processorNames);

  const second = new ClassFileToJavaSourceDecompiler();
  for (const name of processorNames) {
    assert.notEqual(Reflect.get(decompiler, name), Reflect.get(second, name));
  }
});

test("three-argument decompile creates one message without a configuration header", () => {
  const loader = new StubLoader();
  const printer = new StubPrinter();
  const decompiler = new CapturingDecompiler();

  decompiler.decompile(loader, printer, "example/Basic");

  assert.equal(decompiler.hookCalls, 1);
  assert.ok(decompiler.capturedMessage instanceof Message);
  const messageHeaders = headers(decompiler.capturedMessage);
  assert.deepEqual([...messageHeaders.keys()], [
    "mainInternalTypeName",
    "loader",
    "printer",
  ]);
  assert.equal(messageHeaders.get("mainInternalTypeName"), "example/Basic");
  assert.equal(messageHeaders.get("loader"), loader);
  assert.equal(messageHeaders.get("printer"), printer);
  assert.equal(messageHeaders.has("configuration"), false);
  assert.equal(decompiler.capturedMessage.getBody(), null);
});

test("four-argument decompile retains configuration identity and distinguishes explicit null", () => {
  const loader = new StubLoader();
  const printer = new StubPrinter();
  const configuration: DecompilerConfiguration = new Map([
    ["realignLineNumbers", true],
  ]);
  const configured = new CapturingDecompiler();

  configured.decompile(loader, printer, "example/Configured", configuration);

  assert.ok(configured.capturedMessage instanceof Message);
  const configuredHeaders = headers(configured.capturedMessage);
  assert.deepEqual([...configuredHeaders.keys()], [
    "mainInternalTypeName",
    "configuration",
    "loader",
    "printer",
  ]);
  assert.equal(configuredHeaders.get("configuration"), configuration);

  const explicitNull = new CapturingDecompiler();
  explicitNull.decompile(
    loader,
    printer,
    "example/NullConfiguration",
    null as unknown as DecompilerConfiguration,
  );
  assert.ok(explicitNull.capturedMessage instanceof Message);
  const nullHeaders = headers(explicitNull.capturedMessage);
  assert.equal(nullHeaders.has("configuration"), true);
  assert.equal(nullHeaders.get("configuration"), null);
});

test("the protected message hook runs the six retained processors in source order", () => {
  const message = new Message({ marker: "body" });
  const failure = new Error("unused");
  const recorder: StageRecorder = {
    expectedMessage: message,
    events: [],
    failureStage: null,
    failure,
  };
  const decompiler = new PipelineDecompiler();

  assert.deepEqual(decompiler.defaultProcessorNames(), [
    "DeserializeClassFileProcessor",
    "ClassFileToJavaSyntaxProcessor",
    "JavaSyntaxToJavaFragmentProcessor",
    "LayoutFragmentProcessor",
    "JavaFragmentToTokenProcessor",
    "WriteTokenProcessor",
  ]);

  decompiler.install(recorder);
  decompiler.run(message);

  assert.deepEqual(recorder.events, [
    "deserializer:true",
    "converter:true",
    "fragmenter:true",
    "layouter:true",
    "tokenizer:true",
    "writer:true",
  ]);
  assert.deepEqual(message.getBody(), { marker: "body" });
});

test("processor failures propagate unchanged and prevent later stages", () => {
  const message = new Message();
  const failure = new Error("stop");
  failure.name = "StageException";
  const recorder: StageRecorder = {
    expectedMessage: message,
    events: [],
    failureStage: "fragmenter",
    failure,
  };
  const decompiler = new PipelineDecompiler();
  decompiler.install(recorder);

  assert.throws(() => decompiler.run(message), (error: unknown) => error === failure);
  assert.deepEqual(recorder.events, [
    "deserializer:true",
    "converter:true",
    "fragmenter:true",
  ]);
});
