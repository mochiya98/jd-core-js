import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import { CompilationUnit } from "../../src/org/jd/core/v1/model/javasyntax/CompilationUnit.ts";
import { BaseMemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseMemberDeclaration.ts";
import type { BaseTypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseTypeDeclaration.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import type { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { JavaSyntaxToJavaFragmentProcessor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/JavaSyntaxToJavaFragmentProcessor.ts";
import { CompilationUnitVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/CompilationUnitVisitor.ts";
import { SearchImportsVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/SearchImportsVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class RecordingMessage extends Message {
  public readonly events: string[];

  public constructor(body: unknown, events: string[]) {
    super(body);
    this.events = events;
  }

  public override getHeader<T>(name: string): T | null;
  public override getHeader<T>(name: string, defaultValue: T): T;
  public override getHeader<T>(name: string, defaultValue?: T): T | null {
    this.events.push(`getHeader:${name}`);
    return arguments.length >= 2
      ? super.getHeader(name, defaultValue as T)
      : super.getHeader<T>(name);
  }

  public override getBody<T>(): T | null {
    this.events.push("getBody");
    return super.getBody<T>();
  }

  public override setHeader(name: string, value: unknown): void {
    this.events.push(`setHeader:${name}:${String(value)}`);
    super.setHeader(name, value);
  }

  public override setBody(body: unknown): void {
    this.events.push(`setBody:${body?.constructor.name ?? "null"}`);
    super.setBody(body);
  }
}

class RecordingTypeDeclaration
  extends BaseMemberDeclaration
  implements BaseTypeDeclaration
{
  public failureVisitor: "search" | "compilation" | null = null;

  private readonly events: string[];
  private readonly lineNumber: number;
  private readonly failure: Error;

  public constructor(events: string[], lineNumber: number, failure: Error) {
    super();
    this.events = events;
    this.lineNumber = lineNumber;
    this.failure = failure;
  }

  public override isClassDeclaration(): boolean {
    return false;
  }

  public accept(visitor: DeclarationVisitor): void {
    if (visitor instanceof SearchImportsVisitor) {
      this.events.push("accept:SearchImportsVisitor");
      if (this.failureVisitor === "search") {
        throw this.failure;
      }
      visitor.visitIntegerConstantExpression({
        getLineNumber: () => this.lineNumber,
      } as unknown as IntegerConstantExpression);
      return;
    }

    if (visitor instanceof CompilationUnitVisitor) {
      this.events.push("accept:CompilationUnitVisitor");
      if (this.failureVisitor === "compilation") {
        throw this.failure;
      }
      return;
    }

    this.events.push(`accept:${visitor.constructor.name}`);
  }
}

const loader: Loader = {
  canLoad(): boolean {
    assert.fail("the synthetic declaration does not visit object types");
  },
  load(): Uint8Array | null {
    assert.fail("the fragmenter does not load bytes");
  },
};

function createCase(): {
  readonly events: string[];
  readonly initialBody: CompilationUnit;
  readonly message: RecordingMessage;
  readonly declaration: RecordingTypeDeclaration;
  readonly failure: Error;
} {
  const events: string[] = [];
  const failure = new Error("boom");
  const declaration = new RecordingTypeDeclaration(events, 27, failure);
  const initialBody = new CompilationUnit(declaration);
  const message = new RecordingMessage(initialBody, events);
  message.setHeader("loader", loader);
  message.setHeader("mainInternalTypeName", "Main");
  message.setHeader("majorVersion", 52);
  events.length = 0;
  return { events, initialBody, message, declaration, failure };
}

test("processor preserves Java header, visitor, and body-transition order", () => {
  const { events, message } = createCase();

  const result = new JavaSyntaxToJavaFragmentProcessor().process(message);

  assert.equal(result, undefined);
  assert.deepEqual(events, [
    "getHeader:loader",
    "getHeader:mainInternalTypeName",
    "getHeader:majorVersion",
    "getBody",
    "accept:LocalTypeNamesVisitor",
    "accept:SearchImportsVisitor",
    "setHeader:maxLineNumber:27",
    "accept:CompilationUnitVisitor",
    "setBody:ExpressionVisitorFragments",
  ]);
  assert.equal(message.getHeader("maxLineNumber"), 27);

  const fragments = message.getBody<DefaultList<Fragment>>();
  assert.ok(fragments instanceof DefaultList);
  assert.equal(fragments.size(), 1);
});

test("search failure precedes max-line mutation and body replacement", () => {
  const { events, initialBody, message, declaration, failure } = createCase();
  declaration.failureVisitor = "search";

  assert.throws(
    () => new JavaSyntaxToJavaFragmentProcessor().process(message),
    (error: unknown) => error === failure,
  );
  assert.deepEqual(events, [
    "getHeader:loader",
    "getHeader:mainInternalTypeName",
    "getHeader:majorVersion",
    "getBody",
    "accept:LocalTypeNamesVisitor",
    "accept:SearchImportsVisitor",
  ]);
  assert.equal(message.getHeader("maxLineNumber"), null);
  assert.equal(message.getBody(), initialBody);
});

test("compilation failure occurs after max-line mutation but before body replacement", () => {
  const { events, initialBody, message, declaration, failure } = createCase();
  declaration.failureVisitor = "compilation";

  assert.throws(
    () => new JavaSyntaxToJavaFragmentProcessor().process(message),
    (error: unknown) => error === failure,
  );
  assert.deepEqual(events, [
    "getHeader:loader",
    "getHeader:mainInternalTypeName",
    "getHeader:majorVersion",
    "getBody",
    "accept:LocalTypeNamesVisitor",
    "accept:SearchImportsVisitor",
    "setHeader:maxLineNumber:27",
    "accept:CompilationUnitVisitor",
  ]);
  assert.equal(message.getHeader("maxLineNumber"), 27);
  assert.equal(message.getBody(), initialBody);
});
