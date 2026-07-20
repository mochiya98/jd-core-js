import assert from "node:assert/strict";
import test from "node:test";

import { CharacterUtil } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/util/CharacterUtil.ts";
import { StringUtil } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/util/StringUtil.ts";

function assertErrorName(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("CharacterUtil preserves Java char escaping and signed int conversion", () => {
  const cases: ReadonlyArray<readonly [number, string]> = [
    ["\\".charCodeAt(0), "\\\\"],
    ["\b".charCodeAt(0), "\\b"],
    ["\f".charCodeAt(0), "\\f"],
    ["\n".charCodeAt(0), "\\n"],
    ["\r".charCodeAt(0), "\\r"],
    ["\t".charCodeAt(0), "\\t"],
    ["'".charCodeAt(0), "\\'"],
    [0, "\\000"],
    [7, "\\007"],
    [31, "\\037"],
    [32, " "],
    [126, "~"],
    [127, "\\u007F"],
    [160, "\\u00A0"],
    [161, "¡"],
    [172, "¬"],
    [173, "\\u00AD"],
    [174, "®"],
    [0x20ac, "€"],
    [0xd83d, "\ud83d"],
    [0x10000, "\u0000"],
    [0x1f600, "\uf600"],
    [0xffffffff, "\\0/7"],
  ];

  for (const [value, expected] of cases) {
    assert.equal(CharacterUtil.escapeChar(value), expected, String(value));
  }
});

test("StringUtil escapes only Java string-literal trigger code units", () => {
  assert.equal(StringUtil.escapeString("plain € \u007f \u00ad"), "plain € \u007f \u00ad");
  assert.equal(
    StringUtil.escapeString("abc \\ \b \f \n \r \t \" \u0000 \u0007 \u001f def"),
    "abc \\\\ \\b \\f \\n \\r \\t \\\" \\000 \\007 \\037 def",
  );
  assert.equal(
    StringUtil.escapeString("A\u007f\u00ad\\B\u0007"),
    "A\u007f\u00ad\\\\B\\007",
  );
  assert.equal(StringUtil.escapeString("\ud83d\ude00\ud83d"), "\ud83d\ude00\ud83d");
  assertErrorName(
    () => StringUtil.escapeString(null as unknown as string),
    "NullPointerException",
  );
});
