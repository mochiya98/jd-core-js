import assert from "node:assert/strict";
import test from "node:test";

import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { createRecordingTokenVisitor } from "../support/tokenDispatchHarness.ts";

const singletonEntries = [
  ["AT", "@"],
  ["COMMA", ","],
  ["COLON", ":"],
  ["COLON_COLON", "::"],
  ["COMMA_SPACE", ", "],
  ["DIAMOND", "<>"],
  ["DOT", "."],
  ["DIMENSION_1", "[]"],
  ["DIMENSION_2", "[][]"],
  ["INFINITE_FOR", " (;;)"],
  ["LEFTRIGHTCURLYBRACKETS", "{}"],
  ["LEFTROUNDBRACKET", "("],
  ["RIGHTROUNDBRACKET", ")"],
  ["LEFTRIGHTROUNDBRACKETS", "()"],
  ["LEFTANGLEBRACKET", "<"],
  ["RIGHTANGLEBRACKET", ">"],
  ["QUESTIONMARK", "?"],
  ["QUESTIONMARK_SPACE", "? "],
  ["SPACE", " "],
  ["SPACE_AND_SPACE", " & "],
  ["SPACE_ARROW_SPACE", " -> "],
  ["SPACE_COLON_SPACE", " : "],
  ["SPACE_EQUAL_SPACE", " = "],
  ["SPACE_QUESTION_SPACE", " ? "],
  ["SPACE_LEFTROUNDBRACKET", " ("],
  ["SEMICOLON", ";"],
  ["SEMICOLON_SPACE", "; "],
  ["VARARGS", "... "],
  ["VERTICALLINE", "|"],
  ["EXCLAMATION", "!"],
] as const;

type SingletonName = (typeof singletonEntries)[number][0];

class TextTokenProbe extends TextToken {
  public getProtectedText(): string | null {
    return this.text;
  }

  public attemptReplacement(value: string | null): void {
    // @ts-expect-error Java final payload maps to a readonly TypeScript field.
    this.text = value;
  }
}

function assertProtectedAndReadonlySurface(): void {
  const token = new TextToken("surface");
  // @ts-expect-error Java exposes text only to TextToken subclasses.
  void token.text;
  // @ts-expect-error Java static final singleton references are readonly.
  TextToken.AT = new TextToken("@");
}
void assertProtectedAndReadonlySurface;

function singleton(name: SingletonName): TextToken {
  return TextToken[name];
}

test("TextToken preserves public construction, payload, and exact text", () => {
  const token = new TextToken("custom");
  const nullToken = new TextToken(null);
  const probe = new TextTokenProbe("protected");

  assert.equal(token.getText(), "custom");
  assert.equal(token.toString(), "TextToken{'custom'}");
  assert.equal(nullToken.getText(), null);
  assert.equal(nullToken.toString(), "TextToken{'null'}");
  assert.equal(probe.getProtectedText(), "protected");
});

test("TextToken exposes all thirty exact shared singleton instances", () => {
  const tokens = singletonEntries.map(([name, text]) => {
    const token = singleton(name);
    assert.strictEqual(token, singleton(name));
    assert.ok(token instanceof TextToken);
    assert.equal(token.getText(), text);
    assert.equal(token.toString(), `TextToken{'${text}'}`);
    return token;
  });

  assert.equal(tokens.length, 30);
  assert.equal(new Set(tokens).size, 30);
  assert.notStrictEqual(new TextToken("@"), TextToken.AT);
});

test("TextToken dispatches only to the exact text-token visitor slot", () => {
  const token = new TextToken("dispatch");
  const { calls, visitor } = createRecordingTokenVisitor();

  token.accept(visitor);

  assert.deepEqual(calls, [{ method: "visitTextToken", token }]);
});

test("TextToken fails when the null visitor is dereferenced", () => {
  assert.throws(
    () => new TextToken("null visitor").accept(null as unknown as TokenVisitor),
    TypeError,
  );
});
