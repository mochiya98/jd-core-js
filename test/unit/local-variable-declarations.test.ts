import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import { LocalVariableDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclaration.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { LocalVariableDeclarators } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarators.ts";
import type { VariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/VariableInitializer.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class TestVariableInitializer implements VariableInitializer {
  public readonly label: string;
  private readonly lineNumber: number;

  public constructor(label: string, lineNumber: number) {
    this.label = label;
    this.lineNumber = lineNumber;
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public isExpressionVariableInitializer(): boolean {
    return false;
  }

  public getExpression(): unknown {
    return null;
  }

  public accept(_visitor: DeclarationVisitor): void {}

  public toString(): string {
    return this.label;
  }
}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitLocalVariableDeclaration(declaration: unknown): void {
    this.calls.push(["declaration", declaration]);
  }

  public override visitLocalVariableDeclarator(declarator: unknown): void {
    this.calls.push(["declarator", declarator]);
  }

  public override visitLocalVariableDeclarators(declarators: unknown): void {
    this.calls.push(["declarators", declarators]);
  }
}

test("LocalVariableDeclarator preserves constructors, mutation, Base defaults, and exact text", () => {
  const initializer = new TestVariableInitializer("initializer", 17);
  const nameOnly = new LocalVariableDeclarator("value");
  const withInitializer = new LocalVariableDeclarator("other", initializer);
  const full = new LocalVariableDeclarator(0x1_0000_0001, null, initializer);

  assert.equal(nameOnly.getName(), "value");
  assert.equal(nameOnly.getLineNumber(), 0);
  assert.equal(nameOnly.getDimension(), 0);
  assert.equal(nameOnly.getVariableInitializer(), null);
  assert.equal(
    nameOnly.toString(),
    "LocalVariableDeclarator{name=value, dimension0, variableInitializer=null}",
  );

  assert.equal(withInitializer.getVariableInitializer(), initializer);
  assert.equal(full.getLineNumber(), 1);
  assert.equal(full.getName(), null);
  assert.equal(full.getVariableInitializer(), initializer);

  full.setName("renamed");
  full.setDimension(0xffff_ffff);
  assert.equal(full.getName(), "renamed");
  assert.equal(full.getDimension(), -1);
  assert.equal(
    full.toString(),
    "LocalVariableDeclarator{name=renamed, dimension-1, variableInitializer=initializer}",
  );

  assert.equal(full.isList(), false);
  assert.equal(full.getFirst(), full);
  assert.equal(full.getLast(), full);
  assert.equal(full.size(), 1);
  assertJavaError(() => full.getList(), "UnsupportedOperationException");

  const iterator = full.iterator();
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), full);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
  assert.deepEqual([...full], [full]);
});

test("LocalVariableDeclarators preserves Java collection construction and first line behavior", () => {
  const first = new LocalVariableDeclarator(21, "first", null);
  const second = new LocalVariableDeclarator(34, "second", null);
  const source = [first, second];

  const empty = new LocalVariableDeclarators();
  const capacity = new LocalVariableDeclarators(4);
  const collection = new LocalVariableDeclarators(source);
  const one = new LocalVariableDeclarators([first]);
  const noElements = new LocalVariableDeclarators([]);
  source[0] = second;

  assert.equal(empty.size(), 0);
  assert.equal(capacity.size(), 0);
  assert.equal(one.size(), 1);
  assert.equal(noElements.size(), 0);
  assert.equal(empty.getLineNumber(), 0);
  assert.equal(collection.getLineNumber(), 21);
  assert.equal(collection.get(0), first);
  assert.equal(collection.get(1), second);
  assert.equal(collection.isList(), true);
  assert.equal(collection.getFirst(), first);
  assert.equal(collection.getLast(), second);
  assert.equal(collection.getList(), collection);
  assert.equal(
    collection.toString(),
    "[LocalVariableDeclarator{name=first, dimension0, variableInitializer=null}, LocalVariableDeclarator{name=second, dimension0, variableInitializer=null}]",
  );

  assertJavaError(() => new LocalVariableDeclarators(-1), "IllegalArgumentException");
  assertJavaError(
    () =>
      new LocalVariableDeclarators(
        null as unknown as Iterable<LocalVariableDeclarator>,
      ),
    "NullPointerException",
  );

  const nullable = new LocalVariableDeclarators([
    null as unknown as LocalVariableDeclarator,
  ]);
  assertJavaError(() => nullable.getLineNumber(), "NullPointerException");

  const iterator = collection.iterator();
  assert.equal(iterator.next(), first);
  collection.add(new LocalVariableDeclarator("third"));
  assertJavaError(() => iterator.next(), "ConcurrentModificationException");
});

test("LocalVariableDeclaration preserves identity, mutation, nulls, and exact visitor dispatch", () => {
  const first = new LocalVariableDeclarator("first");
  const second = new LocalVariableDeclarator("second");
  const declaration = new LocalVariableDeclaration(PrimitiveType.TYPE_INT, first);
  const visitor = new RecordingVisitor();

  assert.equal(declaration.isFinal(), false);
  assert.equal(declaration.getType(), PrimitiveType.TYPE_INT);
  assert.equal(declaration.getLocalVariableDeclarators(), first);

  declaration.setFinal(true);
  declaration.setLocalVariableDeclarators(second);
  assert.equal(declaration.isFinal(), true);
  assert.equal(declaration.getLocalVariableDeclarators(), second);

  declaration.accept(visitor);
  first.accept(visitor);
  const declarators = new LocalVariableDeclarators([first, second]);
  declarators.accept(visitor);
  assert.deepEqual(visitor.calls, [
    ["declaration", declaration],
    ["declarator", first],
    ["declarators", declarators],
  ]);

  const nullable = new LocalVariableDeclaration(null, null);
  nullable.setLocalVariableDeclarators(null);
  assert.equal(nullable.getType(), null);
  assert.equal(nullable.getLocalVariableDeclarators(), null);
});
