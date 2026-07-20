import assert from "node:assert/strict";
import test from "node:test";

import type { Printer } from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { BooleanConstantToken } from "../../src/org/jd/core/v1/model/token/BooleanConstantToken.ts";
import { CharacterConstantToken } from "../../src/org/jd/core/v1/model/token/CharacterConstantToken.ts";
import { DeclarationToken } from "../../src/org/jd/core/v1/model/token/DeclarationToken.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../src/org/jd/core/v1/model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { NumericConstantToken } from "../../src/org/jd/core/v1/model/token/NumericConstantToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../src/org/jd/core/v1/model/token/StartMarkerToken.ts";
import { StringConstantToken } from "../../src/org/jd/core/v1/model/token/StringConstantToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { PrintTokenVisitor } from "../../src/org/jd/core/v1/service/writer/visitor/PrintTokenVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import {
  RecordingPrinter,
  type PrinterCall,
} from "../support/RecordingPrinter.ts";

class ExposedPrintTokenVisitor extends PrintTokenVisitor {
  public getIndex(): number {
    return this.index;
  }

  public getNewLineCount(): number {
    return this.newLineCount;
  }

  public setIndex(index: number): void {
    this.index = index | 0;
  }
}

class FailingPrinter extends RecordingPrinter {
  public failure: Error | null = null;
  public failMethod: string | null = null;

  private fail(method: string): void {
    if (this.failMethod === method && this.failure !== null) {
      throw this.failure;
    }
  }

  public override endLine(): void {
    super.endLine();
    this.fail("endLine");
  }
}

function run(tokens: DefaultList<Token>): PrinterCall[] {
  const printer = new RecordingPrinter();
  const visitor = new PrintTokenVisitor();
  visitor.start(printer, tokens);
  for (const token of tokens) {
    token.accept(visitor);
  }
  visitor.end();
  return printer.calls;
}

function exceptionName(operation: () => void): string {
  try {
    operation();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("PrintTokenVisitor dispatches every printable token with exact arguments", () => {
  const tokens = new DefaultList<Token>([
    new LineNumberToken(7),
    new BooleanConstantToken(true),
    new BooleanConstantToken(false),
    new CharacterConstantToken("x", "Owner"),
    new DeclarationToken(3, "Type", "name", "()V"),
    new KeywordToken("if"),
    new NumericConstantToken("123"),
    new ReferenceToken(2, "Type", "field", "I", "Owner"),
    new StringConstantToken("value", "Owner"),
    new TextToken("text"),
    StartMarkerToken.COMMENT,
    EndMarkerToken.COMMENT,
    StartBlockToken.START_BLOCK,
    EndBlockToken.END_BLOCK,
  ]);

  assert.deepEqual(run(tokens), [
    { method: "startLine", arguments: [7] },
    { method: "printKeyword", arguments: ["true"] },
    { method: "printKeyword", arguments: ["false"] },
    { method: "printStringConstant", arguments: ["'x'", "Owner"] },
    {
      method: "printDeclaration",
      arguments: [3, "Type", "name", "()V"],
    },
    { method: "printKeyword", arguments: ["if"] },
    { method: "printNumericConstant", arguments: ["123"] },
    {
      method: "printReference",
      arguments: [2, "Type", "field", "I", "Owner"],
    },
    { method: "printStringConstant", arguments: ['"value"', "Owner"] },
    { method: "printText", arguments: ["text"] },
    { method: "startMarker", arguments: [1] },
    { method: "endMarker", arguments: [1] },
    { method: "printText", arguments: ["{"] },
    { method: "indent", arguments: [] },
    { method: "unindent", arguments: [] },
    { method: "printText", arguments: ["}"] },
    { method: "endLine", arguments: [] },
  ]);
});

test("PrintTokenVisitor searches line numbers and emits pending newlines in Java order", () => {
  const tokens = new DefaultList<Token>([
    StartBlockToken.START_RESOURCES_BLOCK,
    NewLineToken.NEWLINE_1,
    EndBlockToken.END_RESOURCES_BLOCK,
    new NewLineToken(4),
    new LineNumberToken(20),
    new TextToken("next"),
  ]);

  assert.deepEqual(run(tokens), [
    { method: "startLine", arguments: [0] },
    { method: "printText", arguments: ["("] },
    { method: "indent", arguments: [] },
    { method: "indent", arguments: [] },
    { method: "unindent", arguments: [] },
    { method: "unindent", arguments: [] },
    { method: "endLine", arguments: [] },
    { method: "startLine", arguments: [0] },
    { method: "printText", arguments: [")"] },
    { method: "endLine", arguments: [] },
    { method: "extraLine", arguments: [2] },
    { method: "startLine", arguments: [0] },
    { method: "endLine", arguments: [] },
    { method: "startLine", arguments: [20] },
    { method: "printText", arguments: ["next"] },
    { method: "endLine", arguments: [] },
  ]);

  assert.deepEqual(
    run(new DefaultList<Token>([new TextToken("before"), new LineNumberToken(9)])),
    [
      { method: "startLine", arguments: [9] },
      { method: "printText", arguments: ["before"] },
      { method: "endLine", arguments: [] },
    ],
  );
});

test("PrintTokenVisitor preserves nullable Java string payloads", () => {
  const tokens = new DefaultList<Token>([
    new CharacterConstantToken(null, null),
    new DeclarationToken(1, null, null, null),
    new KeywordToken(null),
    new NumericConstantToken(null),
    new ReferenceToken(2, null, null, null, null),
    new StringConstantToken(null, null),
    new TextToken(null),
    new EndBlockToken(null),
  ]);

  assert.deepEqual(run(tokens), [
    { method: "startLine", arguments: [0] },
    { method: "printStringConstant", arguments: ["'null'", null] },
    { method: "printDeclaration", arguments: [1, null, null, null] },
    { method: "printKeyword", arguments: [null] },
    { method: "printNumericConstant", arguments: [null] },
    {
      method: "printReference",
      arguments: [2, null, null, null, null],
    },
    { method: "printStringConstant", arguments: ['"null"', null] },
    { method: "printText", arguments: [null] },
    { method: "unindent", arguments: [] },
    { method: "printText", arguments: [null] },
    { method: "endLine", arguments: [] },
  ]);
});

test("PrintTokenVisitor preserves mutable sentinel and signed counter overflow", () => {
  const previousUnknownLineNumber = PrintTokenVisitor.UNKNOWN_LINE_NUMBER;
  try {
    PrintTokenVisitor.UNKNOWN_LINE_NUMBER = 77;
    assert.deepEqual(run(new DefaultList<Token>(new TextToken("value"))), [
      { method: "startLine", arguments: [77] },
      { method: "printText", arguments: ["value"] },
      { method: "endLine", arguments: [] },
    ]);
  } finally {
    PrintTokenVisitor.UNKNOWN_LINE_NUMBER = previousUnknownLineNumber;
  }

  assert.deepEqual(
    run(
      new DefaultList<Token>([
        new TextToken("a"),
        new NewLineToken(0x7fff_ffff),
        NewLineToken.NEWLINE_1,
        new TextToken("b"),
      ]),
    ),
    [
      { method: "startLine", arguments: [0] },
      { method: "printText", arguments: ["a"] },
      { method: "printText", arguments: ["b"] },
      { method: "endLine", arguments: [] },
    ],
  );

  const visitor = new ExposedPrintTokenVisitor();
  const printer = new RecordingPrinter();
  const token = new TextToken("x");
  visitor.start(printer, new DefaultList<Token>(token));
  visitor.setIndex(0x7fff_ffff);
  token.accept(visitor);
  assert.equal(visitor.getIndex(), -0x8000_0000);
});

test("PrintTokenVisitor preserves Java-shaped list failures and pending state", () => {
  const printer = new RecordingPrinter();

  assert.equal(
    exceptionName(() =>
      new PrintTokenVisitor().start(printer, new DefaultList<Token>()),
    ),
    "IndexOutOfBoundsException",
  );
  assert.equal(
    exceptionName(() =>
      new PrintTokenVisitor().start(
        null as unknown as Printer,
        new DefaultList<Token>(),
      ),
    ),
    "IndexOutOfBoundsException",
  );
  const nullElements = new DefaultList<unknown>();
  nullElements.add(null);
  assert.equal(
    exceptionName(() =>
      new PrintTokenVisitor().start(
        printer,
        nullElements as unknown as DefaultList<Token>,
      ),
    ),
    "NullPointerException",
  );
  assert.equal(
    exceptionName(() =>
      new PrintTokenVisitor().start(
        printer,
        new DefaultList<unknown>({}) as unknown as DefaultList<Token>,
      ),
    ),
    "ClassCastException",
  );
  assert.equal(
    exceptionName(() =>
      new PrintTokenVisitor().start(
        null as unknown as Printer,
        new DefaultList<Token>(new TextToken("x")),
      ),
    ),
    "NullPointerException",
  );

  const tokens = new DefaultList<Token>([
    new TextToken("a"),
    NewLineToken.NEWLINE_1,
    new TextToken("b"),
  ]);
  const failingPrinter = new FailingPrinter();
  const visitor = new ExposedPrintTokenVisitor();
  visitor.start(failingPrinter, tokens);
  tokens.get(0).accept(visitor);
  tokens.get(1).accept(visitor);
  const failure = new Error("endLine");
  failingPrinter.failure = failure;
  failingPrinter.failMethod = "endLine";

  assert.throws(() => tokens.get(2).accept(visitor), (error: unknown) => error === failure);
  assert.equal(visitor.getIndex(), 2);
  assert.equal(visitor.getNewLineCount(), 1);
  assert.deepEqual(failingPrinter.calls, [
    { method: "startLine", arguments: [0] },
    { method: "printText", arguments: ["a"] },
    { method: "endLine", arguments: [] },
  ]);
});
