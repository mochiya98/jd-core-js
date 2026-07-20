import assert from "node:assert/strict";
import test from "node:test";

import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";

test("Message stores and retrieves headers", () => {
  const message = new Message();

  assert.equal(message.getHeader("absent"), null);

  message.setHeader("majorVersion", 52);

  assert.equal(message.getHeader<number>("majorVersion"), 52);
});

test("Message returns the supplied default for an absent or null header", () => {
  const message = new Message();

  message.setHeader("presentButNull", null);

  assert.equal(message.getHeader("absent", false), false);
  assert.equal(message.getHeader("presentButNull", false), false);
});

test("Message removes headers and returns the previous value", () => {
  const message = new Message();
  message.setHeader("loader", "loader-value");

  assert.equal(message.removeHeader("loader"), "loader-value");
  assert.equal(message.getHeader("loader"), null);
  assert.equal(message.removeHeader("loader"), null);
});

test("Message stores and replaces its body", () => {
  const message = new Message();

  assert.equal(message.getBody(), null);
  message.setBody({ stage: "classfile" });

  assert.deepEqual(message.getBody<{ stage: string }>(), { stage: "classfile" });

  message.setBody(["token"]);
  assert.deepEqual(message.getBody<string[]>(), ["token"]);
});

test("Message normalizes TypeScript undefined to Java null", () => {
  const message = new Message(undefined);

  assert.equal(message.getBody(), null);

  message.setHeader("undefined", undefined);
  assert.equal(message.getHeader("undefined"), null);
  assert.equal(message.getHeader("undefined", "default"), "default");
  assert.equal(message.removeHeader("undefined"), null);

  message.setBody(undefined);
  assert.equal(message.getBody(), null);
});
