import assert from "node:assert/strict";
import test from "node:test";

import { PrinterMarkerType } from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { EndMarkerToken } from "../../src/org/jd/core/v1/model/token/EndMarkerToken.ts";
import { StartMarkerToken } from "../../src/org/jd/core/v1/model/token/StartMarkerToken.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { createRecordingTokenVisitor } from "../support/tokenDispatchHarness.ts";

class StartMarkerTokenProbe extends StartMarkerToken {
  public constructor(type: number) {
    super(type);
  }

  public replaceType(type: number): void {
    this.type = type | 0;
  }
}

class EndMarkerTokenProbe extends EndMarkerToken {
  public constructor(type: number) {
    super(type);
  }

  public replaceType(type: number): void {
    this.type = type | 0;
  }
}

if (false) {
  // @ts-expect-error StartMarkerToken preserves Java's protected constructor.
  new StartMarkerToken(PrinterMarkerType.COMMENT);
  // @ts-expect-error EndMarkerToken preserves Java's protected constructor.
  new EndMarkerToken(PrinterMarkerType.COMMENT);
}

const startSingletons = [
  ["COMMENT", StartMarkerToken.COMMENT, PrinterMarkerType.COMMENT],
  ["JAVADOC", StartMarkerToken.JAVADOC, PrinterMarkerType.JAVADOC],
  ["ERROR", StartMarkerToken.ERROR, PrinterMarkerType.ERROR],
  [
    "IMPORT_STATEMENTS",
    StartMarkerToken.IMPORT_STATEMENTS,
    PrinterMarkerType.IMPORT_STATEMENTS,
  ],
] as const;

const endSingletons = [
  ["COMMENT", EndMarkerToken.COMMENT, PrinterMarkerType.COMMENT],
  ["JAVADOC", EndMarkerToken.JAVADOC, PrinterMarkerType.JAVADOC],
  ["ERROR", EndMarkerToken.ERROR, PrinterMarkerType.ERROR],
  [
    "IMPORT_STATEMENTS",
    EndMarkerToken.IMPORT_STATEMENTS,
    PrinterMarkerType.IMPORT_STATEMENTS,
  ],
] as const;

test("StartMarkerToken preserves protected signed type storage and four singleton identities", () => {
  const probe = new StartMarkerTokenProbe(0x1_0000_0001);

  assert.equal(probe.getType(), 1);
  assert.equal(probe.toString(), "StartMarkerToken{'1'}");
  probe.replaceType(0xffff_ffff);
  assert.equal(probe.getType(), -1);
  assert.equal(probe.toString(), "StartMarkerToken{'-1'}");

  assert.equal(new Set(startSingletons.map(([, token]) => token)).size, 4);
  for (const [, token, type] of startSingletons) {
    assert.ok(token instanceof StartMarkerToken);
    assert.equal(token.getType(), type);
    assert.equal(token.toString(), `StartMarkerToken{'${String(type)}'}`);
    assert.strictEqual(token, token);
  }
});

test("EndMarkerToken preserves protected signed type storage and four singleton identities", () => {
  const probe = new EndMarkerTokenProbe(-0x8000_0001);

  assert.equal(probe.getType(), 0x7fff_ffff);
  probe.replaceType(0xffff_ffff);
  assert.equal(probe.getType(), -1);
  assert.equal(probe.toString(), "EndMarkerToken{'-1'}");

  assert.equal(new Set(endSingletons.map(([, token]) => token)).size, 4);
  for (const [, token, type] of endSingletons) {
    assert.ok(token instanceof EndMarkerToken);
    assert.equal(token.getType(), type);
    assert.equal(token.toString(), `EndMarkerToken{'${String(type)}'}`);
    assert.strictEqual(token, token);
  }
});

test("start and end marker tokens use paired values but distinct identities", () => {
  for (let index = 0; index < startSingletons.length; index++) {
    const start = startSingletons[index]?.[1];
    const end = endSingletons[index]?.[1];

    assert.notStrictEqual(start, end);
    assert.equal(start?.getType(), end?.getType());
  }
});

test("start and end marker tokens dispatch to separate exact visitor slots", () => {
  const start = StartMarkerToken.ERROR;
  const end = EndMarkerToken.ERROR;
  const { calls, visitor } = createRecordingTokenVisitor();

  start.accept(visitor);
  end.accept(visitor);

  assert.deepEqual(calls, [
    { method: "visitStartMarkerToken", token: start },
    { method: "visitEndMarkerToken", token: end },
  ]);
});

test("start and end marker tokens fail when the null visitor is dereferenced", () => {
  const visitor = null as unknown as TokenVisitor;

  assert.throws(() => StartMarkerToken.COMMENT.accept(visitor), TypeError);
  assert.throws(() => EndMarkerToken.COMMENT.accept(visitor), TypeError);
});
