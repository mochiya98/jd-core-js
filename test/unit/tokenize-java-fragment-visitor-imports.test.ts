import assert from "node:assert/strict";
import test from "node:test";

import {
  ImportsFragment,
  type ImportsFragmentImport,
} from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { EndMarkerToken } from "../../src/org/jd/core/v1/model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import { StartMarkerToken } from "../../src/org/jd/core/v1/model/token/StartMarkerToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { TokenizeJavaFragmentVisitor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/visitor/TokenizeJavaFragmentVisitor.ts";

function values(fragment: ImportsFragment): readonly ImportsFragmentImport[] {
  return Array.from(fragment.getImports());
}

function emittedReferences(tokens: Iterable<Token>): readonly ReferenceToken[] {
  return Array.from(tokens).filter(
    (token): token is ReferenceToken => token instanceof ReferenceToken,
  );
}

test("tokenizer emits sorted import statements without reordering the fragment map", () => {
  const fragment = new ImportsFragment(0);
  fragment.addImport("org/junit/Assert/*", "org.junit.Assert.*");
  fragment.addImport("java/util/ArrayList", "java.util.ArrayList");
  fragment.addImport("unicode/supplementary", "pkg.\u{1f600}");
  fragment.addImport("unicode/bmp", "pkg.\ue000");
  fragment.initLineCounts();

  const callerOrderBefore = values(fragment);
  const visitor = new TokenizeJavaFragmentVisitor(1);
  fragment.accept(visitor);
  const tokens = visitor.getTokens().toArray();
  const callerOrderAfter = values(fragment);

  assert.deepEqual(callerOrderAfter, callerOrderBefore);
  assert.equal(tokens.length, 22);
  assert.strictEqual(tokens[0], StartMarkerToken.IMPORT_STATEMENTS);
  assert.strictEqual(tokens.at(-1), EndMarkerToken.IMPORT_STATEMENTS);

  const references = emittedReferences(tokens);
  assert.deepEqual(
    references.map((token) => token.getName()),
    ["java.util.ArrayList", "org.junit.Assert.*", "pkg.\u{1f600}", "pkg.\ue000"],
  );
  assert.deepEqual(
    references.map((token) => [
      token.getType(),
      token.getInternalTypeName(),
      token.getDescriptor(),
      token.getOwnerInternalName(),
    ]),
    [
      [ReferenceToken.TYPE, "java/util/ArrayList", null, null],
      [ReferenceToken.TYPE, "org/junit/Assert/*", null, null],
      [ReferenceToken.TYPE, "unicode/supplementary", null, null],
      [ReferenceToken.TYPE, "unicode/bmp", null, null],
    ],
  );

  const importKeywords = tokens.filter(
    (token): token is KeywordToken => token instanceof KeywordToken,
  );
  assert.equal(importKeywords.length, 4);
  assert.equal(importKeywords[0]!.getKeyword(), "import");
  assert.ok(importKeywords.every((token) => token === importKeywords[0]));

  for (let index = 0; index < references.length; index++) {
    const offset = 1 + index * 5;
    assert.strictEqual(tokens[offset], importKeywords[0]);
    assert.strictEqual(tokens[offset + 1], TextToken.SPACE);
    assert.strictEqual(tokens[offset + 2], references[index]);
    assert.strictEqual(tokens[offset + 3], TextToken.SEMICOLON);
    assert.strictEqual(tokens[offset + 4], NewLineToken.NEWLINE_1);
  }
});

test("tokenizer emits only import markers for an initialized empty fragment", () => {
  const fragment = new ImportsFragment(0);
  fragment.initLineCounts();
  const visitor = new TokenizeJavaFragmentVisitor(0);

  fragment.accept(visitor);

  assert.deepEqual(visitor.getTokens().toArray(), [
    StartMarkerToken.IMPORT_STATEMENTS,
    EndMarkerToken.IMPORT_STATEMENTS,
  ]);
});

test("a single import preserves nullable reference fields", () => {
  const fragment = new ImportsFragment(0);
  fragment.addImport("nullable/Type", null);
  fragment.initLineCounts();
  const visitor = new TokenizeJavaFragmentVisitor(0);

  fragment.accept(visitor);

  const reference = emittedReferences(visitor.getTokens())[0];
  assert.ok(reference instanceof ReferenceToken);
  assert.equal(reference.getInternalTypeName(), "nullable/Type");
  assert.equal(reference.getName(), null);
  assert.equal(reference.getDescriptor(), null);
  assert.equal(reference.getOwnerInternalName(), null);
});

test("null qualified names fail during sorting before markers are emitted", () => {
  const fragment = new ImportsFragment(0);
  fragment.addImport("valid/Type", "valid.Type");
  fragment.addImport("nullable/Type", null);
  fragment.initLineCounts();
  const visitor = new TokenizeJavaFragmentVisitor(0);

  assert.throws(
    () => fragment.accept(visitor),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(visitor.getTokens().size(), 0);
});

test("equal qualified names preserve caller import-map order", () => {
  const fragment = new ImportsFragment(0);
  fragment.addImport("tie/One", "same.Name");
  fragment.addImport("tie/Two", "same.Name");
  fragment.initLineCounts();
  const callerOrder = values(fragment).map((value) => value.getInternalName());
  const visitor = new TokenizeJavaFragmentVisitor(0);

  fragment.accept(visitor);

  assert.deepEqual(
    emittedReferences(visitor.getTokens()).map((token) =>
      token.getInternalTypeName(),
    ),
    callerOrder,
  );
});

test("a direct null import fragment fails before emitting output", () => {
  const visitor = new TokenizeJavaFragmentVisitor(0);

  assert.throws(
    () => visitor.visitImportsFragment(null as unknown as ImportsFragment),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(visitor.getTokens().size(), 0);
});
