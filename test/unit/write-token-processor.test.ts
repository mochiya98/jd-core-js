import assert from "node:assert/strict";
import test from "node:test";

import type { Printer } from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { WriteTokenProcessor } from "../../src/org/jd/core/v1/service/writer/WriteTokenProcessor.ts";
import { PrintTokenVisitor } from "../../src/org/jd/core/v1/service/writer/visitor/PrintTokenVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { RecordingPrinter } from "../support/RecordingPrinter.ts";

class RecordingMessage extends Message {
  public readonly events: string[];

  public constructor(body: unknown, events: string[]) {
    super(body);
    this.events = events;
  }

  public override getHeader<T>(name: string): T | null;
  public override getHeader<T>(name: string, defaultValue: T): T;
  public override getHeader<T>(name: string, defaultValue?: T): T | null {
    this.events.push(`getHeader:${name}`);
    return arguments.length >= 2
      ? super.getHeader(name, defaultValue as T)
      : super.getHeader<T>(name);
  }

  public override getBody<T>(): T | null {
    this.events.push("getBody");
    return super.getBody<T>();
  }
}

class LifecyclePrinter extends RecordingPrinter {
  public failureMethod: string | null = null;
  public failure: Error | null = null;

  private readonly events: string[];

  public constructor(events: string[]) {
    super();
    this.events = events;
  }

  private fail(method: string): void {
    if (this.failureMethod === method) {
      throw this.failure;
    }
  }

  public override start(
    maxLineNumber: number,
    majorVersion: number,
    minorVersion: number,
  ): void {
    this.events.push(
      `printer:start:${maxLineNumber}:${majorVersion}:${minorVersion}`,
    );
    super.start(maxLineNumber, majorVersion, minorVersion);
    this.fail("start");
  }

  public override startLine(lineNumber: number): void {
    this.events.push(`printer:startLine:${lineNumber}`);
    super.startLine(lineNumber);
    this.fail("startLine");
  }

  public override printText(text: string | null): void {
    this.events.push(`printer:printText:${String(text)}`);
    super.printText(text);
    this.fail("printText");
  }

  public override endLine(): void {
    this.events.push("printer:endLine");
    super.endLine();
    this.fail("endLine");
  }

  public override end(): void {
    this.events.push("printer:end");
    super.end();
    this.fail("end");
  }
}

class RecordingToken implements Token {
  public failure: Error | null = null;

  private readonly events: string[];
  private readonly label: string;

  public constructor(events: string[], label: string) {
    this.events = events;
    this.label = label;
  }

  public accept(visitor: TokenVisitor): void {
    if (visitor instanceof PrintTokenVisitor) {
      this.events.push(`accept:${this.label}`);
      if (this.failure !== null) {
        throw this.failure;
      }
    }

    new TextToken(this.label).accept(visitor);
  }
}

class IteratorFailureList implements Iterable<Token> {
  private readonly lineToken = new LineNumberToken(7);
  private readonly failure: Error;

  public constructor(failure: Error) {
    this.failure = failure;
  }

  public get(index: number): Token {
    if (index !== 0) {
      const error = new Error();
      error.name = "IndexOutOfBoundsException";
      throw error;
    }
    return this.lineToken;
  }

  public size(): number {
    return 1;
  }

  public [Symbol.iterator](): Iterator<Token> {
    return {
      next: (): IteratorResult<Token> => {
        throw this.failure;
      },
    };
  }
}

function createMessage(
  body: unknown,
  printer: unknown,
  events: string[],
): RecordingMessage {
  const message = new RecordingMessage(body, events);
  message.setHeader("printer", printer);
  message.setHeader("maxLineNumber", 22);
  message.setHeader("majorVersion", 61);
  message.setHeader("minorVersion", 0);
  return message;
}

function exceptionName(operation: () => void): string {
  try {
    operation();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("processor preserves header access and complete writer lifecycle order", () => {
  const events: string[] = [];
  const printer = new LifecyclePrinter(events);
  const first = new RecordingToken(events, "first");
  const second = new RecordingToken(events, "second");
  const tokens = new DefaultList<Token>([
    new LineNumberToken(7),
    first,
    second,
  ]);
  const message = createMessage(tokens, printer, events);

  const result = new WriteTokenProcessor().process(message);

  assert.equal(result, undefined);
  assert.deepEqual(events, [
    "getHeader:printer",
    "getBody",
    "getHeader:maxLineNumber",
    "getHeader:majorVersion",
    "getHeader:minorVersion",
    "printer:start:22:61:0",
    "printer:startLine:7",
    "accept:first",
    "printer:printText:first",
    "accept:second",
    "printer:printText:second",
    "printer:endLine",
    "printer:end",
  ]);
  assert.equal(message.getBody(), tokens);
});

test("processor preserves printer and body cast timing", () => {
  const badPrinterEvents: string[] = [];
  const badPrinterMessage = createMessage(
    new DefaultList<Token>(new LineNumberToken(7)),
    { start(): void {} },
    badPrinterEvents,
  );

  assert.equal(
    exceptionName(() => new WriteTokenProcessor().process(badPrinterMessage)),
    "ClassCastException",
  );
  assert.deepEqual(badPrinterEvents, ["getHeader:printer"]);

  const badBodyEvents: string[] = [];
  const badBodyPrinter = new LifecyclePrinter(badBodyEvents);
  const badBodyMessage = createMessage({}, badBodyPrinter, badBodyEvents);

  assert.equal(
    exceptionName(() => new WriteTokenProcessor().process(badBodyMessage)),
    "ClassCastException",
  );
  assert.deepEqual(badBodyEvents, ["getHeader:printer", "getBody"]);
});

test("processor preserves integer header unboxing order", () => {
  const cases = [
    {
      name: "maxLineNumber",
      expected: [
        "getHeader:printer",
        "getBody",
        "getHeader:maxLineNumber",
      ],
    },
    {
      name: "majorVersion",
      expected: [
        "getHeader:printer",
        "getBody",
        "getHeader:maxLineNumber",
        "getHeader:majorVersion",
      ],
    },
    {
      name: "minorVersion",
      expected: [
        "getHeader:printer",
        "getBody",
        "getHeader:maxLineNumber",
        "getHeader:majorVersion",
        "getHeader:minorVersion",
      ],
    },
  ] as const;

  for (const { name, expected } of cases) {
    const events: string[] = [];
    const printer = new LifecyclePrinter(events);
    const message = createMessage(
      new DefaultList<Token>(new LineNumberToken(7)),
      printer,
      events,
    );
    message.removeHeader(name);

    assert.equal(
      exceptionName(() => new WriteTokenProcessor().process(message)),
      "NullPointerException",
    );
    assert.deepEqual(events, expected);
  }

  const wrongTypeEvents: string[] = [];
  const wrongTypeMessage = createMessage(
    new DefaultList<Token>(new LineNumberToken(7)),
    new LifecyclePrinter(wrongTypeEvents),
    wrongTypeEvents,
  );
  wrongTypeMessage.setHeader("maxLineNumber", "22");

  assert.equal(
    exceptionName(() => new WriteTokenProcessor().process(wrongTypeMessage)),
    "ClassCastException",
  );
  assert.deepEqual(wrongTypeEvents, [
    "getHeader:printer",
    "getBody",
    "getHeader:maxLineNumber",
  ]);
});

test("null and empty bodies fail only after printer start", () => {
  for (const { body, expected } of [
    { body: null, expected: "NullPointerException" },
    { body: new DefaultList<Token>(), expected: "IndexOutOfBoundsException" },
  ]) {
    const events: string[] = [];
    const printer = new LifecyclePrinter(events);
    const message = createMessage(body, printer, events);

    assert.equal(
      exceptionName(() => new WriteTokenProcessor().process(message)),
      expected,
    );
    assert.deepEqual(events, [
      "getHeader:printer",
      "getBody",
      "getHeader:maxLineNumber",
      "getHeader:majorVersion",
      "getHeader:minorVersion",
      "printer:start:22:61:0",
    ]);
    assert.equal(message.getBody(), body);
  }
});

test("a null printer fails after all values are captured but before visitor start", () => {
  const events: string[] = [];
  const tokens = new DefaultList<Token>(new LineNumberToken(7));
  const message = createMessage(tokens, null, events);

  assert.equal(
    exceptionName(() => new WriteTokenProcessor().process(message)),
    "NullPointerException",
  );
  assert.deepEqual(events, [
    "getHeader:printer",
    "getBody",
    "getHeader:maxLineNumber",
    "getHeader:majorVersion",
    "getHeader:minorVersion",
  ]);
  assert.equal(message.getBody(), tokens);
});

test("loop element casts occur after visitor start and preserve partial state", () => {
  for (const { value, expected } of [
    { value: {}, expected: "ClassCastException" },
    { value: null, expected: "NullPointerException" },
  ]) {
    const events: string[] = [];
    const printer = new LifecyclePrinter(events);
    const tokens = new DefaultList<unknown>([
      new LineNumberToken(7),
      value,
    ]);
    const message = createMessage(tokens, printer, events);

    assert.equal(
      exceptionName(() => new WriteTokenProcessor().process(message)),
      expected,
    );
    assert.deepEqual(events, [
      "getHeader:printer",
      "getBody",
      "getHeader:maxLineNumber",
      "getHeader:majorVersion",
      "getHeader:minorVersion",
      "printer:start:22:61:0",
      "printer:startLine:7",
    ]);
    assert.equal(message.getBody(), tokens);
  }
});

test("token and iterator failures propagate unchanged without finalization", () => {
  const tokenEvents: string[] = [];
  const tokenPrinter = new LifecyclePrinter(tokenEvents);
  const tokenFailure = new Error("token");
  const failingToken = new RecordingToken(tokenEvents, "failing");
  failingToken.failure = tokenFailure;
  const tokenList = new DefaultList<Token>([
    new LineNumberToken(7),
    failingToken,
  ]);
  const tokenMessage = createMessage(tokenList, tokenPrinter, tokenEvents);

  assert.throws(
    () => new WriteTokenProcessor().process(tokenMessage),
    (error: unknown) => error === tokenFailure,
  );
  assert.deepEqual(tokenEvents, [
    "getHeader:printer",
    "getBody",
    "getHeader:maxLineNumber",
    "getHeader:majorVersion",
    "getHeader:minorVersion",
    "printer:start:22:61:0",
    "printer:startLine:7",
    "accept:failing",
  ]);

  const iteratorEvents: string[] = [];
  const iteratorPrinter = new LifecyclePrinter(iteratorEvents);
  const iteratorFailure = new Error("iterator");
  const iteratorList = new IteratorFailureList(iteratorFailure);
  const iteratorMessage = createMessage(
    iteratorList,
    iteratorPrinter,
    iteratorEvents,
  );

  assert.throws(
    () => new WriteTokenProcessor().process(iteratorMessage),
    (error: unknown) => error === iteratorFailure,
  );
  assert.deepEqual(iteratorEvents, [
    "getHeader:printer",
    "getBody",
    "getHeader:maxLineNumber",
    "getHeader:majorVersion",
    "getHeader:minorVersion",
    "printer:start:22:61:0",
    "printer:startLine:7",
  ]);
});

test("printer failures stop at the exact lifecycle stage without cleanup", () => {
  const cases = [
    {
      method: "start",
      expected: ["printer:start:22:61:0"],
    },
    {
      method: "startLine",
      expected: ["printer:start:22:61:0", "printer:startLine:7"],
    },
    {
      method: "printText",
      expected: [
        "printer:start:22:61:0",
        "printer:startLine:7",
        "accept:value",
        "printer:printText:value",
      ],
    },
    {
      method: "endLine",
      expected: [
        "printer:start:22:61:0",
        "printer:startLine:7",
        "accept:value",
        "printer:printText:value",
        "printer:endLine",
      ],
    },
    {
      method: "end",
      expected: [
        "printer:start:22:61:0",
        "printer:startLine:7",
        "accept:value",
        "printer:printText:value",
        "printer:endLine",
        "printer:end",
      ],
    },
  ] as const;

  for (const { method, expected } of cases) {
    const events: string[] = [];
    const printer = new LifecyclePrinter(events);
    const failure = new Error(method);
    printer.failureMethod = method;
    printer.failure = failure;
    const tokens = new DefaultList<Token>([
      new LineNumberToken(7),
      new RecordingToken(events, "value"),
    ]);
    const message = createMessage(tokens, printer, events);

    assert.throws(
      () => new WriteTokenProcessor().process(message),
      (error: unknown) => error === failure,
    );
    assert.deepEqual(events.slice(5), expected);
    assert.equal(message.getBody(), tokens);
  }
});

test("processor preserves a null message dereference as NullPointerException", () => {
  assert.equal(
    exceptionName(() =>
      new WriteTokenProcessor().process(null as unknown as Message),
    ),
    "NullPointerException",
  );
});
