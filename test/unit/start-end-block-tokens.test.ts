import assert from "node:assert/strict";
import test from "node:test";

import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { createRecordingTokenVisitor } from "../support/tokenDispatchHarness.ts";

class StartBlockTokenProbe extends StartBlockToken {
  public constructor(text: string | null) {
    super(text);
  }

  public replaceText(text: string | null): void {
    this.text = text;
  }
}

class EndBlockTokenProbe extends EndBlockToken {
  public replaceText(text: string | null): void {
    this.text = text;
  }
}

if (false) {
  // @ts-expect-error StartBlockToken preserves Java's protected constructor.
  new StartBlockToken("{");
}

const startSingletons = [
  ["START_BLOCK", StartBlockToken.START_BLOCK, "{"],
  ["START_ARRAY_BLOCK", StartBlockToken.START_ARRAY_BLOCK, "["],
  [
    "START_ARRAY_INITIALIZER_BLOCK",
    StartBlockToken.START_ARRAY_INITIALIZER_BLOCK,
    "{",
  ],
  ["START_PARAMETERS_BLOCK", StartBlockToken.START_PARAMETERS_BLOCK, "("],
  ["START_RESOURCES_BLOCK", StartBlockToken.START_RESOURCES_BLOCK, "("],
  [
    "START_DECLARATION_OR_STATEMENT_BLOCK",
    StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK,
    "",
  ],
] as const;

const endSingletons = [
  ["END_BLOCK", EndBlockToken.END_BLOCK, "}"],
  ["END_ARRAY_BLOCK", EndBlockToken.END_ARRAY_BLOCK, "]"],
  [
    "END_ARRAY_INITIALIZER_BLOCK",
    EndBlockToken.END_ARRAY_INITIALIZER_BLOCK,
    "}",
  ],
  ["END_PARAMETERS_BLOCK", EndBlockToken.END_PARAMETERS_BLOCK, ")"],
  ["END_RESOURCES_BLOCK", EndBlockToken.END_RESOURCES_BLOCK, ")"],
  [
    "END_DECLARATION_OR_STATEMENT_BLOCK",
    EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
    "",
  ],
] as const;

test("StartBlockToken preserves protected construction, mutable text, and six distinct singletons", () => {
  const probe = new StartBlockTokenProbe(null);

  assert.equal(probe.getText(), null);
  assert.equal(probe.toString(), "StartBlockToken{'null'}");
  probe.replaceText("custom");
  assert.equal(probe.getText(), "custom");
  assert.equal(probe.toString(), "StartBlockToken{'custom'}");

  assert.equal(new Set(startSingletons.map(([, token]) => token)).size, 6);
  for (const [, token, text] of startSingletons) {
    assert.ok(token instanceof StartBlockToken);
    assert.equal(token.getText(), text);
    assert.equal(token.toString(), `StartBlockToken{'${text}'}`);
    assert.strictEqual(token, token);
  }
  assert.notStrictEqual(
    StartBlockToken.START_BLOCK,
    StartBlockToken.START_ARRAY_INITIALIZER_BLOCK,
  );
  assert.notStrictEqual(
    StartBlockToken.START_PARAMETERS_BLOCK,
    StartBlockToken.START_RESOURCES_BLOCK,
  );
});

test("EndBlockToken preserves public construction, mutable text, and six distinct singletons", () => {
  const token = new EndBlockToken(null);
  const probe = new EndBlockTokenProbe("custom");

  assert.equal(token.getText(), null);
  assert.equal(token.toString(), "EndBlockToken{'null'}");
  assert.equal(probe.getText(), "custom");
  probe.replaceText(null);
  assert.equal(probe.getText(), null);
  assert.equal(probe.toString(), "EndBlockToken{'null'}");

  assert.equal(new Set(endSingletons.map(([, singleton]) => singleton)).size, 6);
  for (const [, singleton, text] of endSingletons) {
    assert.ok(singleton instanceof EndBlockToken);
    assert.equal(singleton.getText(), text);
    assert.equal(singleton.toString(), `EndBlockToken{'${text}'}`);
    assert.strictEqual(singleton, singleton);
    assert.notStrictEqual(singleton, new EndBlockToken(text));
  }
  assert.notStrictEqual(
    EndBlockToken.END_BLOCK,
    EndBlockToken.END_ARRAY_INITIALIZER_BLOCK,
  );
  assert.notStrictEqual(
    EndBlockToken.END_PARAMETERS_BLOCK,
    EndBlockToken.END_RESOURCES_BLOCK,
  );
});

test("start and end block tokens dispatch to separate exact visitor slots", () => {
  const start = StartBlockToken.START_ARRAY_BLOCK;
  const end = EndBlockToken.END_ARRAY_BLOCK;
  const { calls, visitor } = createRecordingTokenVisitor();

  start.accept(visitor);
  end.accept(visitor);

  assert.deepEqual(calls, [
    { method: "visitStartBlockToken", token: start },
    { method: "visitEndBlockToken", token: end },
  ]);
});

test("start and end block tokens fail when the null visitor is dereferenced", () => {
  const visitor = null as unknown as TokenVisitor;

  assert.throws(() => StartBlockToken.START_BLOCK.accept(visitor), TypeError);
  assert.throws(() => EndBlockToken.END_BLOCK.accept(visitor), TypeError);
});
