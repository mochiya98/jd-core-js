import assert from "node:assert/strict";
import test from "node:test";

import { CharacterConstantToken } from "../../src/org/jd/core/v1/model/token/CharacterConstantToken.ts";
import { StringConstantToken } from "../../src/org/jd/core/v1/model/token/StringConstantToken.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { createRecordingTokenVisitor } from "../support/tokenDispatchHarness.ts";

class CharacterConstantTokenProbe extends CharacterConstantToken {
  public getProtectedCharacter(): string | null {
    return this.c;
  }

  public getProtectedOwnerInternalName(): string | null {
    return this.ownerInternalName;
  }

  public replaceCharacter(character: string | null): void {
    this.c = character;
  }

  public replaceOwnerInternalName(ownerInternalName: string | null): void {
    this.ownerInternalName = ownerInternalName;
  }
}

class StringConstantTokenProbe extends StringConstantToken {
  public getProtectedText(): string | null {
    return this.text;
  }

  public getProtectedOwnerInternalName(): string | null {
    return this.ownerInternalName;
  }

  public replaceText(text: string | null): void {
    this.text = text;
  }

  public replaceOwnerInternalName(ownerInternalName: string | null): void {
    this.ownerInternalName = ownerInternalName;
  }
}

function assertProtectedSurface(): void {
  const character = new CharacterConstantToken("a", "Owner");
  const string = new StringConstantToken("text", "Owner");

  // @ts-expect-error Java exposes character only to subclasses.
  void character.c;
  // @ts-expect-error Java exposes owner only to subclasses.
  void character.ownerInternalName;
  // @ts-expect-error Java exposes text only to subclasses.
  void string.text;
  // @ts-expect-error Java exposes owner only to subclasses.
  void string.ownerInternalName;
}
void assertProtectedSurface;

test("CharacterConstantToken preserves nullable mutable payloads and exact text", () => {
  const token = new CharacterConstantToken("\\n", "example/Owner");
  const nullToken = new CharacterConstantToken(null, null);
  const probe = new CharacterConstantTokenProbe("a", "before/Owner");

  assert.equal(token.getCharacter(), "\\n");
  assert.equal(token.getOwnerInternalName(), "example/Owner");
  assert.equal(token.toString(), "CharacterConstantToken{'\\n'}");
  assert.equal(nullToken.getCharacter(), null);
  assert.equal(nullToken.getOwnerInternalName(), null);
  assert.equal(nullToken.toString(), "CharacterConstantToken{'null'}");
  assert.equal(probe.getProtectedCharacter(), "a");
  assert.equal(probe.getProtectedOwnerInternalName(), "before/Owner");

  probe.replaceCharacter("\\u0041");
  probe.replaceOwnerInternalName(null);
  assert.equal(probe.getCharacter(), "\\u0041");
  assert.equal(probe.getOwnerInternalName(), null);
  assert.equal(probe.toString(), "CharacterConstantToken{'\\u0041'}");
});

test("StringConstantToken preserves nullable mutable payloads and exact text", () => {
  const token = new StringConstantToken("a\\\"b", "example/Owner");
  const nullToken = new StringConstantToken(null, null);
  const probe = new StringConstantTokenProbe("before", "before/Owner");

  assert.equal(token.getText(), "a\\\"b");
  assert.equal(token.getOwnerInternalName(), "example/Owner");
  assert.equal(token.toString(), "StringConstantToken{'a\\\"b'}");
  assert.equal(nullToken.getText(), null);
  assert.equal(nullToken.getOwnerInternalName(), null);
  assert.equal(nullToken.toString(), "StringConstantToken{'null'}");
  assert.equal(probe.getProtectedText(), "before");
  assert.equal(probe.getProtectedOwnerInternalName(), "before/Owner");

  probe.replaceText("after");
  probe.replaceOwnerInternalName(null);
  assert.equal(probe.getText(), "after");
  assert.equal(probe.getOwnerInternalName(), null);
  assert.equal(probe.toString(), "StringConstantToken{'after'}");
});

test("character and string tokens retain caller reference identity without coercion", () => {
  const characterValue = new String("\\n");
  const characterOwner = new String("character/Owner");
  const stringValue = new String("text");
  const stringOwner = new String("string/Owner");
  const character = new CharacterConstantToken(
    characterValue as unknown as string,
    characterOwner as unknown as string,
  );
  const string = new StringConstantToken(
    stringValue as unknown as string,
    stringOwner as unknown as string,
  );

  assert.strictEqual(character.getCharacter(), characterValue);
  assert.strictEqual(character.getOwnerInternalName(), characterOwner);
  assert.strictEqual(string.getText(), stringValue);
  assert.strictEqual(string.getOwnerInternalName(), stringOwner);
});

test("character and string tokens dispatch to distinct exact visitor slots", () => {
  const character = new CharacterConstantToken("a", "Owner");
  const string = new StringConstantToken("text", "Owner");
  const { calls, visitor } = createRecordingTokenVisitor();

  character.accept(visitor);
  string.accept(visitor);

  assert.deepEqual(calls, [
    { method: "visitCharacterConstantToken", token: character },
    { method: "visitStringConstantToken", token: string },
  ]);
});

test("character and string tokens fail when the null visitor is dereferenced", () => {
  const visitor = null as unknown as TokenVisitor;

  assert.throws(
    () => new CharacterConstantToken("a", "Owner").accept(visitor),
    TypeError,
  );
  assert.throws(
    () => new StringConstantToken("text", "Owner").accept(visitor),
    TypeError,
  );
});
