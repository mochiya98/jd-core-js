import assert from "node:assert/strict";
import test from "node:test";

import { CompilationUnit } from "../../src/org/jd/core/v1/model/javasyntax/CompilationUnit.ts";
import { BaseMemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseMemberDeclaration.ts";
import type { BaseTypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseTypeDeclaration.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import type { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { UpdateJavaSyntaxTreeProcessor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/processor/UpdateJavaSyntaxTreeProcessor.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RecordingTypeDeclaration
  extends BaseMemberDeclaration
  implements BaseTypeDeclaration
{
  private readonly events: string[];
  private readonly typeMaker: TypeMaker | null;
  private readonly failOnVisitorName: string | null;
  private readonly visitors: DeclarationVisitor[] = [];

  public constructor(
    events: string[],
    typeMaker: TypeMaker | null,
    failOnVisitorName: string | null = null,
  ) {
    super();
    this.events = events;
    this.typeMaker = typeMaker;
    this.failOnVisitorName = failOnVisitorName;
  }

  public override accept(visitor: DeclarationVisitor): void {
    const visitorName = visitor.constructor.name;
    this.visitors.push(visitor);
    this.events.push(
      `accept:${visitorName}:typeMaker=${String(containsReference(visitor, this.typeMaker))}`,
    );

    if (visitorName === this.failOnVisitorName) {
      const error = new Error();
      error.name = "RuntimeException";
      throw error;
    }
  }

  public getVisitors(): readonly DeclarationVisitor[] {
    return this.visitors;
  }
}

function containsReference(root: object, target: object | null): boolean {
  const seen = new Set<object>();

  function search(value: unknown, depth: number): boolean {
    if (value === target) {
      return true;
    }
    if (depth === 0 || typeof value !== "object" || value === null || seen.has(value)) {
      return false;
    }

    seen.add(value);
    for (const child of Object.values(value)) {
      if (search(child, depth - 1)) {
        return true;
      }
    }
    return false;
  }

  return search(root, 5);
}

function recordingMessage(
  events: string[],
  typeMaker: TypeMaker | null,
  compilationUnit: CompilationUnit,
): Message {
  return {
    getHeader<T>(name: string): T | null {
      events.push(`header:${name}`);
      return typeMaker as T | null;
    },
    getBody<T>(): T | null {
      events.push("body");
      return compilationUnit as T;
    },
  } as unknown as Message;
}

test("UpdateJavaSyntaxTreeProcessor reads the message and runs fresh Step 0, Step 1, and Step 2 visitors in order", () => {
  const events: string[] = [];
  const typeMaker = new TypeMaker(null as never);
  const declaration = new RecordingTypeDeclaration(events, typeMaker);
  const compilationUnit = new CompilationUnit(declaration);
  const message = recordingMessage(events, typeMaker, compilationUnit);

  const processor = new UpdateJavaSyntaxTreeProcessor();
  const firstResult = processor.process(message);
  const secondResult = processor.process(message);

  assert.equal(firstResult, undefined);
  assert.equal(secondResult, undefined);
  assert.deepEqual(events, [
    "header:typeMaker",
    "body",
    "accept:UpdateJavaSyntaxTreeStep0Visitor:typeMaker=true",
    "accept:UpdateJavaSyntaxTreeStep1Visitor:typeMaker=true",
    "accept:UpdateJavaSyntaxTreeStep2Visitor:typeMaker=true",
    "header:typeMaker",
    "body",
    "accept:UpdateJavaSyntaxTreeStep0Visitor:typeMaker=true",
    "accept:UpdateJavaSyntaxTreeStep1Visitor:typeMaker=true",
    "accept:UpdateJavaSyntaxTreeStep2Visitor:typeMaker=true",
  ]);

  const visitors = declaration.getVisitors();
  assert.equal(visitors.length, 6);
  assert.notEqual(visitors[0], visitors[3]);
  assert.notEqual(visitors[1], visitors[4]);
  assert.notEqual(visitors[2], visitors[5]);
});

test("UpdateJavaSyntaxTreeProcessor accepts a null typeMaker and stops before Step 2 when Step 1 fails", () => {
  const events: string[] = [];
  const declaration = new RecordingTypeDeclaration(
    events,
    null,
    "UpdateJavaSyntaxTreeStep1Visitor",
  );
  const compilationUnit = new CompilationUnit(declaration);
  const message = recordingMessage(events, null, compilationUnit);

  assert.throws(
    () => new UpdateJavaSyntaxTreeProcessor().process(message),
    (error: unknown) => error instanceof Error && error.name === "RuntimeException",
  );
  assert.deepEqual(events, [
    "header:typeMaker",
    "body",
    "accept:UpdateJavaSyntaxTreeStep0Visitor:typeMaker=true",
    "accept:UpdateJavaSyntaxTreeStep1Visitor:typeMaker=true",
  ]);
});
