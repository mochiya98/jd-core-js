import assert from "node:assert/strict";
import test from "node:test";

import { UNKNOWN_LINE_NUMBER } from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { createRecordingTokenVisitor } from "../support/tokenDispatchHarness.ts";

class LineNumberTokenProbe extends LineNumberToken {
  public replaceLineNumber(lineNumber: number): void {
    this.lineNumber = lineNumber | 0;
  }
}

class NewLineTokenProbe extends NewLineToken {
  public replaceCount(count: number): void {
    this.count = count | 0;
  }
}

test("LineNumberToken preserves signed Java int storage and its unknown singleton", () => {
  const token = new LineNumberToken(0x1_0000_0001);
  const probe = new LineNumberTokenProbe(-0x8000_0001);

  assert.equal(token.getLineNumber(), 1);
  assert.equal(token.toString(), "LineNumberToken{1}");
  assert.equal(probe.getLineNumber(), 0x7fff_ffff);
  probe.replaceLineNumber(0xffff_ffff);
  assert.equal(probe.getLineNumber(), -1);
  assert.equal(probe.toString(), "LineNumberToken{-1}");
  assert.ok(LineNumberToken.UNKNOWN_LINE_NUMBER instanceof LineNumberToken);
  assert.equal(
    LineNumberToken.UNKNOWN_LINE_NUMBER.getLineNumber(),
    UNKNOWN_LINE_NUMBER,
  );
  assert.strictEqual(
    LineNumberToken.UNKNOWN_LINE_NUMBER,
    LineNumberToken.UNKNOWN_LINE_NUMBER,
  );
  assert.notStrictEqual(
    LineNumberToken.UNKNOWN_LINE_NUMBER,
    new LineNumberToken(UNKNOWN_LINE_NUMBER),
  );
});

test("NewLineToken preserves signed Java int storage and distinct shared counts", () => {
  const token = new NewLineToken(0x1_0000_0002);
  const probe = new NewLineTokenProbe(-0x8000_0001);

  assert.equal(token.getCount(), 2);
  assert.equal(token.toString(), "NewLineToken{2}");
  assert.equal(probe.getCount(), 0x7fff_ffff);
  probe.replaceCount(0xffff_ffff);
  assert.equal(probe.getCount(), -1);
  assert.equal(probe.toString(), "NewLineToken{-1}");
  assert.equal(NewLineToken.NEWLINE_1.getCount(), 1);
  assert.equal(NewLineToken.NEWLINE_2.getCount(), 2);
  assert.notStrictEqual(NewLineToken.NEWLINE_1, NewLineToken.NEWLINE_2);
  assert.strictEqual(NewLineToken.NEWLINE_1, NewLineToken.NEWLINE_1);
  assert.strictEqual(NewLineToken.NEWLINE_2, NewLineToken.NEWLINE_2);
  assert.notStrictEqual(NewLineToken.NEWLINE_1, new NewLineToken(1));
  assert.notStrictEqual(NewLineToken.NEWLINE_2, new NewLineToken(2));
});

test("line-number and newline tokens dispatch to distinct exact visitor slots", () => {
  const lineNumber = new LineNumberToken(7);
  const newLine = new NewLineToken(3);
  const { calls, visitor } = createRecordingTokenVisitor();

  lineNumber.accept(visitor);
  newLine.accept(visitor);

  assert.deepEqual(calls, [
    { method: "visitLineNumberToken", token: lineNumber },
    { method: "visitNewLineToken", token: newLine },
  ]);
});

test("line-number and newline tokens fail when the null visitor is dereferenced", () => {
  const visitor = null as unknown as TokenVisitor;

  assert.throws(() => new LineNumberToken(1).accept(visitor), TypeError);
  assert.throws(() => new NewLineToken(1).accept(visitor), TypeError);
});
