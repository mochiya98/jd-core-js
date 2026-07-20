import assert from "node:assert/strict";
import test from "node:test";

import { BooleanConstantToken } from "../../src/org/jd/core/v1/model/token/BooleanConstantToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { NumericConstantToken } from "../../src/org/jd/core/v1/model/token/NumericConstantToken.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { createRecordingTokenVisitor } from "../support/tokenDispatchHarness.ts";

class KeywordTokenProbe extends KeywordToken {
  public getProtectedKeyword(): string | null {
    return this.keyword;
  }

  public replaceKeyword(keyword: string | null): void {
    this.keyword = keyword;
  }
}

class NumericConstantTokenProbe extends NumericConstantToken {
  public getProtectedText(): string | null {
    return this.text;
  }

  public replaceText(text: string | null): void {
    this.text = text;
  }
}

class BooleanConstantTokenProbe extends BooleanConstantToken {
  public getProtectedValue(): boolean {
    return this.value;
  }

  public replaceValue(value: boolean): void {
    this.value = value;
  }
}

function assertProtectedSurface(): void {
  const keyword = new KeywordToken("class");
  const numeric = new NumericConstantToken("1");
  const boolean = new BooleanConstantToken(true);

  // @ts-expect-error Java exposes payload fields only to subclasses.
  void keyword.keyword;
  // @ts-expect-error Java exposes payload fields only to subclasses.
  void numeric.text;
  // @ts-expect-error Java exposes payload fields only to subclasses.
  void boolean.value;
}
void assertProtectedSurface;

test("KeywordToken preserves nullable payload, mutation, and exact text", () => {
  const token = new KeywordToken("class");
  const nullToken = new KeywordToken(null);
  const probe = new KeywordTokenProbe("before");

  assert.equal(token.getKeyword(), "class");
  assert.equal(token.toString(), "KeywordToken{'class'}");
  assert.equal(nullToken.getKeyword(), null);
  assert.equal(nullToken.toString(), "KeywordToken{'null'}");
  assert.equal(probe.getProtectedKeyword(), "before");
  probe.replaceKeyword("after");
  assert.equal(probe.getKeyword(), "after");
});

test("NumericConstantToken preserves nullable payload, mutation, and exact text", () => {
  const token = new NumericConstantToken("-0x1F");
  const nullToken = new NumericConstantToken(null);
  const probe = new NumericConstantTokenProbe("1");

  assert.equal(token.getText(), "-0x1F");
  assert.equal(token.toString(), "NumericConstantToken{'-0x1F'}");
  assert.equal(nullToken.getText(), null);
  assert.equal(nullToken.toString(), "NumericConstantToken{'null'}");
  assert.equal(probe.getProtectedText(), "1");
  probe.replaceText("2L");
  assert.equal(probe.getText(), "2L");
});

test("BooleanConstantToken preserves uncoerced payload, mutation, and lowercase text", () => {
  const trueToken = new BooleanConstantToken(true);
  const falseToken = new BooleanConstantToken(false);
  const nullToken = new BooleanConstantToken(null as unknown as boolean);
  const probe = new BooleanConstantTokenProbe(true);

  assert.equal(trueToken.getValue(), true);
  assert.equal(trueToken.toString(), "BooleanConstantToken{'true'}");
  assert.equal(falseToken.getValue(), false);
  assert.equal(falseToken.toString(), "BooleanConstantToken{'false'}");
  assert.equal(nullToken.getValue(), null);
  assert.equal(nullToken.toString(), "BooleanConstantToken{'null'}");
  assert.equal(probe.getProtectedValue(), true);
  probe.replaceValue(false);
  assert.equal(probe.getValue(), false);
});

test("KeywordToken dispatches only to the exact keyword-token visitor slot", () => {
  const token = new KeywordToken("class");
  const { calls, visitor } = createRecordingTokenVisitor();

  token.accept(visitor);

  assert.deepEqual(calls, [{ method: "visitKeywordToken", token }]);
});

test("NumericConstantToken dispatches only to the exact numeric-token visitor slot", () => {
  const token = new NumericConstantToken("1");
  const { calls, visitor } = createRecordingTokenVisitor();

  token.accept(visitor);

  assert.deepEqual(calls, [{ method: "visitNumericConstantToken", token }]);
});

test("BooleanConstantToken dispatches only to the exact boolean-token visitor slot", () => {
  const token = new BooleanConstantToken(true);
  const { calls, visitor } = createRecordingTokenVisitor();

  token.accept(visitor);

  assert.deepEqual(calls, [{ method: "visitBooleanConstantToken", token }]);
});

test("scalar constant tokens fail when the null visitor is dereferenced", () => {
  const visitor = null as unknown as TokenVisitor;

  assert.throws(() => new KeywordToken("class").accept(visitor), TypeError);
  assert.throws(() => new NumericConstantToken("1").accept(visitor), TypeError);
  assert.throws(() => new BooleanConstantToken(true).accept(visitor), TypeError);
});
