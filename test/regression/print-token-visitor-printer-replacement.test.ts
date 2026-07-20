import assert from "node:assert/strict";
import test from "node:test";

import type { Printer } from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { PrintTokenVisitor } from "../../src/org/jd/core/v1/service/writer/visitor/PrintTokenVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { RecordingPrinter } from "../support/RecordingPrinter.ts";

class ReplaceablePrintTokenVisitor extends PrintTokenVisitor {
  public replacePrinter(printer: Printer | null): void {
    this.printer = printer as Printer;
  }
}

class TrackingTextToken extends TextToken {
  public getterCalls = 0;

  public override getText(): string | null {
    this.getterCalls++;
    return super.getText();
  }
}

class ReplacingPrinter extends RecordingPrinter {
  public replacement: (() => void) | null = null;
  public replaceOn: string | null = null;

  private replace(method: string): void {
    if (this.replaceOn === method && this.replacement !== null) {
      const replacement = this.replacement;
      this.replacement = null;
      replacement();
    }
  }

  public override printText(text: string | null): void {
    super.printText(text);
    this.replace("printText");
  }

  public override endLine(): void {
    super.endLine();
    this.replace("endLine");
  }
}

test("PrintTokenVisitor re-reads its printer field between block calls", () => {
  const first = new ReplacingPrinter();
  const second = new RecordingPrinter();
  const visitor = new ReplaceablePrintTokenVisitor();
  const token = StartBlockToken.START_BLOCK;
  visitor.start(first, new DefaultList<Token>(token));
  first.replaceOn = "printText";
  first.replacement = () => visitor.replacePrinter(second);

  token.accept(visitor);
  visitor.end();

  assert.deepEqual(first.calls, [
    { method: "startLine", arguments: [0] },
    { method: "printText", arguments: ["{"] },
  ]);
  assert.deepEqual(second.calls, [
    { method: "indent", arguments: [] },
    { method: "endLine", arguments: [] },
  ]);
});

test("PrintTokenVisitor re-reads its printer field while preparing newlines", () => {
  const tokens = new DefaultList<Token>([
    new TextToken("a"),
    new NewLineToken(4),
    new TextToken("b"),
  ]);
  const first = new ReplacingPrinter();
  const second = new RecordingPrinter();
  const visitor = new ReplaceablePrintTokenVisitor();
  visitor.start(first, tokens);
  tokens.get(0).accept(visitor);
  tokens.get(1).accept(visitor);
  first.replaceOn = "endLine";
  first.replacement = () => visitor.replacePrinter(second);

  tokens.get(2).accept(visitor);
  visitor.end();

  assert.deepEqual(first.calls, [
    { method: "startLine", arguments: [0] },
    { method: "printText", arguments: ["a"] },
    { method: "endLine", arguments: [] },
  ]);
  assert.deepEqual(second.calls, [
    { method: "extraLine", arguments: [2] },
    { method: "startLine", arguments: [0] },
    { method: "endLine", arguments: [] },
    { method: "startLine", arguments: [0] },
    { method: "printText", arguments: ["b"] },
    { method: "endLine", arguments: [] },
  ]);
});

test("PrintTokenVisitor evaluates printer arguments before a null receiver fails", () => {
  const token = new TrackingTextToken("value");
  const visitor = new ReplaceablePrintTokenVisitor();
  visitor.start(new RecordingPrinter(), new DefaultList<Token>(token));
  visitor.replacePrinter(null);

  assert.throws(
    () => token.accept(visitor),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(token.getterCalls, 1);
});
