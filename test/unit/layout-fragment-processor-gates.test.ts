import assert from "node:assert/strict";
import test from "node:test";

import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { LayoutFragmentProcessor } from "../../src/org/jd/core/v1/service/layouter/LayoutFragmentProcessor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class RecordingLayoutFragmentProcessor extends LayoutFragmentProcessor {
  public readonly calls: DefaultList<Fragment>[] = [];

  protected override layoutFragments(fragments: DefaultList<Fragment>): void {
    this.calls.push(fragments);
  }
}

function messageWithBody(): {
  readonly message: Message;
  readonly fragments: DefaultList<Fragment>;
} {
  const fragments = new DefaultList<Fragment>();
  return { message: new Message(fragments), fragments };
}

function trueConfiguration(value: unknown = true): Map<string, unknown> {
  return new Map<string, unknown>([["realignLineNumbers", value]]);
}

test("LayoutFragmentProcessor activates only when every source gate passes", () => {
  const enabled = messageWithBody();
  enabled.message.setHeader("maxLineNumber", 1);
  enabled.message.setHeader("containsByteCode", null);
  enabled.message.setHeader("showBridgeAndSynthetic", null);
  enabled.message.setHeader("configuration", trueConfiguration());

  const enabledProcessor = new RecordingLayoutFragmentProcessor();
  enabledProcessor.process(enabled.message);

  assert.deepEqual(enabledProcessor.calls, [enabled.fragments]);

  const disabledCases: readonly {
    readonly name: string;
    readonly headers: readonly (readonly [string, unknown])[];
  }[] = [
    { name: "missing max line number", headers: [["configuration", trueConfiguration()]] },
    { name: "unknown max line number", headers: [["maxLineNumber", 0], ["configuration", trueConfiguration()]] },
    { name: "null max line number", headers: [["maxLineNumber", null], ["configuration", trueConfiguration()]] },
    { name: "contains byte code", headers: [["maxLineNumber", 1], ["containsByteCode", true], ["configuration", trueConfiguration()]] },
    { name: "shows bridge and synthetic members", headers: [["maxLineNumber", 1], ["showBridgeAndSynthetic", true], ["configuration", trueConfiguration()]] },
    { name: "missing configuration", headers: [["maxLineNumber", 1]] },
    { name: "null configuration", headers: [["maxLineNumber", 1], ["configuration", null]] },
    { name: "missing realign value", headers: [["maxLineNumber", 1], ["configuration", new Map<string, unknown>()]] },
    { name: "null realign value", headers: [["maxLineNumber", 1], ["configuration", trueConfiguration(null)]] },
    { name: "false realign value", headers: [["maxLineNumber", 1], ["configuration", trueConfiguration(false)]] },
    { name: "case-sensitive realign text", headers: [["maxLineNumber", 1], ["configuration", trueConfiguration("TRUE")]] },
  ];

  for (const disabledCase of disabledCases) {
    const { message } = messageWithBody();
    for (const [name, value] of disabledCase.headers) {
      message.setHeader(name, value);
    }

    const processor = new RecordingLayoutFragmentProcessor();
    processor.process(message);
    assert.equal(processor.calls.length, 0, disabledCase.name);
  }
});

test("LayoutFragmentProcessor uses exact Java toString conversion for realignment", () => {
  const values: readonly unknown[] = [
    true,
    "true",
    {
      toString(): string {
        return "true";
      },
    },
  ];

  for (const value of values) {
    const { message, fragments } = messageWithBody();
    message.setHeader("maxLineNumber", 1);
    message.setHeader("configuration", trueConfiguration(value));

    const processor = new RecordingLayoutFragmentProcessor();
    processor.process(message);
    assert.deepEqual(processor.calls, [fragments]);
  }
});

class RecordingMessage extends Message {
  public readonly events: string[] = [];

  public override getHeader<T>(name: string): T | null;
  public override getHeader<T>(name: string, defaultValue: T): T;
  public override getHeader<T>(name: string, defaultValue?: T): T | null {
    this.events.push(`header:${name}`);
    if (arguments.length >= 2) {
      return super.getHeader(name, defaultValue as T);
    }
    return super.getHeader<T>(name);
  }

  public override getBody<T>(): T | null {
    this.events.push("body");
    return super.getBody<T>();
  }
}

class OrderedLayoutFragmentProcessor extends LayoutFragmentProcessor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super();
    this.events = events;
  }

  protected override layoutFragments(_fragments: DefaultList<Fragment>): void {
    this.events.push("layout");
  }
}

test("LayoutFragmentProcessor preserves header, conversion, body, and layout order", () => {
  const fragments = new DefaultList<Fragment>();
  const message = new RecordingMessage(fragments);
  message.setHeader("maxLineNumber", 1);
  message.setHeader(
    "configuration",
    trueConfiguration({
      toString(): string {
        message.events.push("toString");
        return "true";
      },
    }),
  );

  new OrderedLayoutFragmentProcessor(message.events).process(message);

  assert.deepEqual(message.events, [
    "header:maxLineNumber",
    "header:containsByteCode",
    "header:showBridgeAndSynthetic",
    "header:configuration",
    "toString",
    "body",
    "layout",
  ]);
});

test("LayoutFragmentProcessor preserves source-relative cast failures", () => {
  const cases: readonly {
    readonly name: string;
    readonly body: unknown;
    readonly headers: readonly (readonly [string, unknown])[];
    readonly expectedEvents: readonly string[];
  }[] = [
    {
      name: "maxLineNumber",
      body: new DefaultList<Fragment>(),
      headers: [["maxLineNumber", "1"]],
      expectedEvents: ["header:maxLineNumber"],
    },
    {
      name: "containsByteCode",
      body: new DefaultList<Fragment>(),
      headers: [
        ["maxLineNumber", 1],
        ["containsByteCode", "false"],
      ],
      expectedEvents: [
        "header:maxLineNumber",
        "header:containsByteCode",
      ],
    },
    {
      name: "showBridgeAndSynthetic",
      body: new DefaultList<Fragment>(),
      headers: [
        ["maxLineNumber", 1],
        ["showBridgeAndSynthetic", "false"],
      ],
      expectedEvents: [
        "header:maxLineNumber",
        "header:containsByteCode",
        "header:showBridgeAndSynthetic",
      ],
    },
    {
      name: "configuration",
      body: new DefaultList<Fragment>(),
      headers: [
        ["maxLineNumber", 1],
        ["configuration", {}],
      ],
      expectedEvents: [
        "header:maxLineNumber",
        "header:containsByteCode",
        "header:showBridgeAndSynthetic",
        "header:configuration",
      ],
    },
    {
      name: "body",
      body: [],
      headers: [],
      expectedEvents: [
        "header:maxLineNumber",
        "header:containsByteCode",
        "header:showBridgeAndSynthetic",
        "header:configuration",
        "body",
      ],
    },
  ];

  for (const case_ of cases) {
    const message = new RecordingMessage(case_.body);
    for (const [name, value] of case_.headers) {
      message.setHeader(name, value);
    }

    assert.throws(
      () => new OrderedLayoutFragmentProcessor(message.events).process(message),
      (error: unknown) =>
        error instanceof Error && error.name === "ClassCastException",
      case_.name,
    );
    assert.deepEqual(message.events, case_.expectedEvents, case_.name);
  }
});

test("LayoutFragmentProcessor converts configuration before reading the body", () => {
  const message = new RecordingMessage(new DefaultList<Fragment>());
  message.setHeader("maxLineNumber", 1);
  message.setHeader(
    "configuration",
    trueConfiguration({
      toString(): string {
        message.events.push("toString");
        throw new Error("conversion failed");
      },
    }),
  );

  assert.throws(
    () => new OrderedLayoutFragmentProcessor(message.events).process(message),
    /conversion failed/,
  );
  assert.deepEqual(message.events, [
    "header:maxLineNumber",
    "header:containsByteCode",
    "header:showBridgeAndSynthetic",
    "header:configuration",
    "toString",
  ]);
});


test("LayoutFragmentProcessor preserves enabled null-body failure", () => {
  const message = new Message(null);
  message.setHeader("maxLineNumber", 1);
  message.setHeader("configuration", trueConfiguration());

  assert.throws(
    () => new LayoutFragmentProcessor().process(message),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
});
