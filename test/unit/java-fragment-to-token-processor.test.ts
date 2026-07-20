import assert from "node:assert/strict";
import test from "node:test";

import type { JavaFragment } from "../../src/org/jd/core/v1/model/javafragment/JavaFragment.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { JavaFragmentToTokenProcessor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/JavaFragmentToTokenProcessor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class RecordingMessage extends Message {
  public readonly events: string[];
  public setBodyFailure: Error | null = null;

  public constructor(body: unknown, events: string[]) {
    super(body);
    this.events = events;
  }

  public override getBody<T>(): T | null {
    this.events.push("getBody");
    return super.getBody<T>();
  }

  public override setBody(body: unknown): void {
    this.events.push("setBody");
    if (this.setBodyFailure !== null) {
      throw this.setBodyFailure;
    }
    super.setBody(body);
  }
}

class RecordingFragment implements JavaFragment {
  public failure: Error | null = null;

  private readonly events: string[];
  private readonly label: string;
  private readonly token: Token | null;

  public constructor(
    events: string[],
    label: string,
    token: Token | null = null,
  ) {
    this.events = events;
    this.label = label;
    this.token = token;
  }

  public accept(visitor: JavaFragmentVisitor): void {
    this.events.push(`accept:${this.label}`);
    if (this.failure !== null) {
      throw this.failure;
    }
    if (this.token !== null) {
      new TokensFragment(this.token).accept(visitor);
    }
  }
}

class ReportedSizeList<E> implements Iterable<E> {
  private readonly reportedSize: number;
  private readonly values: readonly E[];

  public constructor(reportedSize: number, values: readonly E[]) {
    this.reportedSize = reportedSize;
    this.values = values;
  }

  public size(): number {
    return this.reportedSize;
  }

  public [Symbol.iterator](): Iterator<E> {
    return this.values[Symbol.iterator]();
  }
}

function exceptionName(operation: () => void): string {
  try {
    operation();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("processor visits fragments in caller order and replaces the body with visitor tokens", () => {
  const events: string[] = [];
  const firstToken = new TextToken("first");
  const secondToken = new TextToken("second");
  const fragments = new ReportedSizeList<JavaFragment>(9, [
    new RecordingFragment(events, "first", firstToken),
    new RecordingFragment(events, "second", secondToken),
  ]);
  const message = new RecordingMessage(fragments, events);

  const result = new JavaFragmentToTokenProcessor().process(message);

  assert.equal(result, undefined);
  assert.deepEqual(events, ["getBody", "accept:first", "accept:second", "setBody"]);
  const tokens = message.getBody<DefaultList<Token>>();
  assert.ok(tokens instanceof DefaultList);
  assert.notEqual(tokens, fragments);
  assert.deepEqual(tokens.toArray(), [firstToken, secondToken]);
});

test("successful capacity hints do not change output size or traversal", () => {
  const events: string[] = [];
  const token = new TextToken("only");
  const fragments = new ReportedSizeList<JavaFragment>(1_000, [
    new RecordingFragment(events, "only", token),
  ]);
  const message = new RecordingMessage(fragments, events);

  new JavaFragmentToTokenProcessor().process(message);

  const tokens = message.getBody<DefaultList<Token>>();
  assert.ok(tokens instanceof DefaultList);
  assert.deepEqual(tokens.toArray(), [token]);
});

test("processor preserves Java body cast and null failure timing", () => {
  for (const { body, expected } of [
    { body: {}, expected: "ClassCastException" },
    { body: null, expected: "NullPointerException" },
  ]) {
    const events: string[] = [];
    const message = new RecordingMessage(body, events);

    assert.equal(
      exceptionName(() => new JavaFragmentToTokenProcessor().process(message)),
      expected,
    );
    assert.deepEqual(events, ["getBody"]);
    assert.equal(message.getBody(), body);
  }
});

test("processor preserves a null message dereference as NullPointerException", () => {
  assert.equal(
    exceptionName(() =>
      new JavaFragmentToTokenProcessor().process(
        null as unknown as Message,
      ),
    ),
    "NullPointerException",
  );
});

test("processor preserves signed capacity overflow before iteration", () => {
  const events: string[] = [];
  const fragments = new ReportedSizeList<JavaFragment>(0x4000_0000, []);
  const message = new RecordingMessage(fragments, events);

  assert.equal(
    exceptionName(() => new JavaFragmentToTokenProcessor().process(message)),
    "IllegalArgumentException",
  );
  assert.deepEqual(events, ["getBody"]);
  assert.equal(message.getBody(), fragments);
});

test("processor preserves element cast and null dereference failures", () => {
  for (const { element, expected } of [
    { element: {}, expected: "ClassCastException" },
    { element: null, expected: "NullPointerException" },
  ]) {
    const events: string[] = [];
    const fragments = new ReportedSizeList<unknown>(1, [element]);
    const message = new RecordingMessage(fragments, events);

    assert.equal(
      exceptionName(() => new JavaFragmentToTokenProcessor().process(message)),
      expected,
    );
    assert.deepEqual(events, ["getBody"]);
    assert.equal(message.getBody(), fragments);
  }
});

test("fragment failures preserve identity and leave the original body installed", () => {
  const events: string[] = [];
  const failure = new Error("boom");
  const first = new RecordingFragment(events, "first", new TextToken("first"));
  const second = new RecordingFragment(events, "second");
  second.failure = failure;
  const fragments = new ReportedSizeList<JavaFragment>(2, [first, second]);
  const message = new RecordingMessage(fragments, events);

  assert.throws(
    () => new JavaFragmentToTokenProcessor().process(message),
    (error: unknown) => error === failure,
  );
  assert.deepEqual(events, ["getBody", "accept:first", "accept:second"]);
  assert.equal(message.getBody(), fragments);
});

test("setBody failure occurs after complete traversal and preserves the original body", () => {
  const events: string[] = [];
  const failure = new Error("setBody");
  const fragments = new ReportedSizeList<JavaFragment>(1, [
    new RecordingFragment(events, "only", new TextToken("only")),
  ]);
  const message = new RecordingMessage(fragments, events);
  message.setBodyFailure = failure;

  assert.throws(
    () => new JavaFragmentToTokenProcessor().process(message),
    (error: unknown) => error === failure,
  );
  assert.deepEqual(events, ["getBody", "accept:only", "setBody"]);
  message.setBodyFailure = null;
  assert.equal(message.getBody(), fragments);
});
