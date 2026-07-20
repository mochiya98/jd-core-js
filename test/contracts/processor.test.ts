import assert from "node:assert/strict";
import test from "node:test";

import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import type { Processor } from "../../src/org/jd/core/v1/model/processor/Processor.ts";

class BodyReplacingProcessor implements Processor {
  public process(message: Message): void {
    message.setBody("next-stage");
  }
}

test("Processor mutates the shared Message synchronously", () => {
  const message = new Message("previous-stage");
  const processor: Processor = new BodyReplacingProcessor();

  const result = processor.process(message);

  assert.equal(result, undefined);
  assert.equal(message.getBody(), "next-stage");
});
