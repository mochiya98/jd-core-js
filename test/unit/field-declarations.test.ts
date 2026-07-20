import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { FieldDeclarators } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarators.ts";
import { VariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/VariableInitializer.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import type { ReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/ReferenceVisitor.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

function javaStringHashCode(value: string): number {
  let hash = 0;

  for (let index = 0; index < value.length; index++) {
    hash = (Math.imul(31, hash) + value.charCodeAt(index)) | 0;
  }

  return hash;
}

function fieldDeclaratorHash(
  name: string,
  dimension: number,
  initializerHash: number,
): number {
  let result = (544_278_669 + javaStringHashCode(name)) | 0;
  result = (Math.imul(31, result) + (dimension | 0)) | 0;
  return (Math.imul(31, result) + (initializerHash | 0)) | 0;
}

function listHash(values: Array<{ hashCode(): number }>): number {
  let result = 1;

  for (const value of values) {
    result = (Math.imul(31, result) + value.hashCode()) | 0;
  }

  return result;
}

class TestVariableInitializer extends VariableInitializer {
  public readonly label: string;
  private readonly valueHash: number;

  public constructor(label: string, valueHash: number) {
    super();
    this.label = label;
    this.valueHash = valueHash;
  }

  public override getLineNumber(): number {
    return 0;
  }

  public override accept(_visitor: DeclarationVisitor): void {}

  public equals(other: unknown): boolean {
    return (
      other instanceof TestVariableInitializer && other.label === this.label
    );
  }

  public hashCode(): number {
    return this.valueHash | 0;
  }

  public override toString(): string {
    return this.label;
  }
}

class TestReference implements Reference {
  public readonly label: string;
  private readonly valueHash: number;

  public constructor(label: string, valueHash: number) {
    this.label = label;
    this.valueHash = valueHash;
  }

  public accept(_visitor: ReferenceVisitor): void {}

  public equals(other: unknown): boolean {
    return other instanceof TestReference && other.label === this.label;
  }

  public hashCode(): number {
    return this.valueHash | 0;
  }
}

class FieldDeclaratorSubclass extends FieldDeclarator {}
class FieldDeclarationSubclass extends FieldDeclaration {}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitFieldDeclaration(declaration: unknown): void {
    this.calls.push(["declaration", declaration]);
  }

  public override visitFieldDeclarator(declarator: unknown): void {
    this.calls.push(["declarator", declarator]);
  }

  public override visitFieldDeclarators(declarators: unknown): void {
    this.calls.push(["declarators", declarators]);
  }
}

test("FieldDeclarator preserves constructors, mutation, Java value semantics, Base defaults, and text", () => {
  const initializer = new TestVariableInitializer("initializer", 0x7fff_ffff);
  const equalInitializer = new TestVariableInitializer(
    "initializer",
    0x7fff_ffff,
  );
  const nameOnly = new FieldDeclarator("value");
  const withInitializer = new FieldDeclarator("other", initializer);
  const full = new FieldDeclarator("value", 0xffff_ffff, initializer);

  assert.equal(nameOnly.getFieldDeclaration(), null);
  assert.equal(nameOnly.getName(), "value");
  assert.equal(nameOnly.getDimension(), 0);
  assert.equal(nameOnly.getVariableInitializer(), null);
  assert.equal(nameOnly.toString(), "FieldDeclarator{value}");
  assert.equal(withInitializer.getVariableInitializer(), initializer);
  assert.equal(full.getDimension(), -1);
  assert.equal(full.getVariableInitializer(), initializer);

  nameOnly.setVariableInitializer(initializer);
  assert.equal(nameOnly.getVariableInitializer(), initializer);
  nameOnly.setVariableInitializer(null);
  assert.equal(nameOnly.getVariableInitializer(), null);

  const equal = new FieldDeclarator("value", -1, equalInitializer);
  const subclass = new FieldDeclaratorSubclass(
    "value",
    -1,
    equalInitializer,
  );
  assert.equal(full.equals(equal), true);
  assert.equal(full.equals(subclass), true);
  assert.equal(subclass.equals(full), true);
  assert.equal(full.equals(new FieldDeclarator("value", 0, equalInitializer)), false);
  assert.equal(full.equals(new FieldDeclarator("other", -1, equalInitializer)), false);
  assert.equal(full.equals(new FieldDeclarator("value", -1, null)), false);
  assert.equal(full.equals({}), false);
  assert.equal(
    full.hashCode(),
    fieldDeclaratorHash("value", -1, 0x7fff_ffff),
  );
  assert.equal(full.hashCode(), equal.hashCode());

  const nullableName = new FieldDeclarator(null as unknown as string);
  assert.equal(nullableName.getName(), null);
  assert.equal(nullableName.toString(), "FieldDeclarator{null}");
  assert.equal(nullableName.equals(nullableName), true);
  assertJavaError(
    () => nullableName.equals(new FieldDeclarator(null as unknown as string)),
    "NullPointerException",
  );
  assertJavaError(() => nullableName.hashCode(), "NullPointerException");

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

test("FieldDeclarators preserves disabled-assertion constructors, list value semantics, and back-reference propagation", () => {
  const first = new FieldDeclarator("first");
  const second = new FieldDeclarator("second");
  const source = [first, second];
  const empty = new FieldDeclarators();
  const capacity = new FieldDeclarators(4);
  const collection = new FieldDeclarators(source);
  const oneCollection = new FieldDeclarators([first]);
  const emptyCollection = new FieldDeclarators([]);
  const oneVararg = new FieldDeclarators(first);
  const varargs = new FieldDeclarators(first, second);
  source[0] = second;

  assert.equal(empty.size(), 0);
  assert.equal(capacity.size(), 0);
  assert.equal(oneCollection.size(), 1);
  assert.equal(emptyCollection.size(), 0);
  assert.equal(oneVararg.size(), 1);
  assert.equal(oneVararg.get(0), first);
  assert.equal(collection.get(0), first);
  assert.equal(collection.get(1), second);
  assert.equal(collection.isList(), true);
  assert.equal(collection.getFirst(), first);
  assert.equal(collection.getLast(), second);
  assert.equal(collection.getList(), collection);
  assert.equal(collection.toString(), "[FieldDeclarator{first}, FieldDeclarator{second}]");
  assert.equal(collection.equals(varargs), true);
  assert.equal(varargs.equals(collection), true);
  assert.equal(collection.hashCode(), listHash([first, second]));
  assert.equal(collection.hashCode(), varargs.hashCode());
  assert.equal(collection.equals(new FieldDeclarators(first)), false);
  assert.equal(collection.equals({}), false);

  assertJavaError(() => new FieldDeclarators(-1), "IllegalArgumentException");
  assertJavaError(
    () =>
      new FieldDeclarators(
        null as unknown as Iterable<FieldDeclarator>,
      ),
    "NullPointerException",
  );

  const declaration = new FieldDeclaration(
    0,
    PrimitiveType.TYPE_INT,
    collection,
  );
  assert.equal(first.getFieldDeclaration(), declaration);
  assert.equal(second.getFieldDeclaration(), declaration);

  const third = new FieldDeclarator("third");
  const partial = new FieldDeclarators([
    third,
    null as unknown as FieldDeclarator,
  ]);
  assertJavaError(
    () => partial.setFieldDeclaration(declaration),
    "NullPointerException",
  );
  assert.equal(third.getFieldDeclaration(), declaration);

  const iterator = collection.iterator();
  assert.equal(iterator.next(), first);
  collection.add(new FieldDeclarator("third"));
  assertJavaError(() => iterator.next(), "ConcurrentModificationException");
});

test("FieldDeclaration preserves constructor back-references, setter asymmetry, equality, hash, text, Base defaults, and dispatch", () => {
  const annotation = new TestReference("annotation", 17);
  const equalAnnotation = new TestReference("annotation", 17);
  const first = new FieldDeclarator("value");
  const declaration = new FieldDeclaration(
    annotation,
    0x1_0000_0001,
    PrimitiveType.TYPE_INT,
    first,
  );

  assert.equal(declaration.getAnnotationReferences(), annotation);
  assert.equal(declaration.getFlags(), 1);
  assert.equal(declaration.getType(), PrimitiveType.TYPE_INT);
  assert.equal(declaration.getFieldDeclarators(), first);
  assert.equal(first.getFieldDeclaration(), declaration);
  assert.equal(
    declaration.toString(),
    "FieldDeclaration{PrimitiveType{primitive=int} FieldDeclarator{value}}",
  );

  declaration.setFlags(0xffff_ffff);
  declaration.setType(PrimitiveType.TYPE_LONG);
  assert.equal(declaration.getFlags(), -1);
  assert.equal(declaration.getType(), PrimitiveType.TYPE_LONG);

  const replacement = new FieldDeclarator("replacement");
  declaration.setFieldDeclarators(replacement);
  assert.equal(declaration.getFieldDeclarators(), replacement);
  assert.equal(replacement.getFieldDeclaration(), null);
  assert.equal(first.getFieldDeclaration(), declaration);

  const equal = new FieldDeclaration(
    equalAnnotation,
    -1,
    PrimitiveType.TYPE_LONG,
    new FieldDeclarator("replacement"),
  );
  const subclass = new FieldDeclarationSubclass(
    equalAnnotation,
    -1,
    PrimitiveType.TYPE_LONG,
    new FieldDeclarator("replacement"),
  );
  assert.equal(declaration.equals(equal), true);
  assert.equal(declaration.equals(subclass), true);
  assert.equal(subclass.equals(declaration), true);
  assert.equal(declaration.equals({}), false);

  let expectedHash = (327_494_460 - 1) | 0;
  expectedHash = (Math.imul(31, expectedHash) + 17) | 0;
  expectedHash =
    (Math.imul(31, expectedHash) + PrimitiveType.TYPE_LONG.hashCode()) | 0;
  expectedHash =
    (Math.imul(31, expectedHash) + replacement.hashCode()) | 0;
  assert.equal(declaration.hashCode(), expectedHash);
  assert.equal(declaration.hashCode(), equal.hashCode());

  assert.equal(declaration.isClassDeclaration(), false);
  assert.equal(declaration.isList(), false);
  assert.equal(declaration.getFirst(), declaration);
  assert.equal(declaration.getLast(), declaration);
  assert.equal(declaration.size(), 1);
  assertJavaError(() => declaration.getList(), "UnsupportedOperationException");

  const visitor = new RecordingVisitor();
  declaration.accept(visitor);
  replacement.accept(visitor);
  const declarators = new FieldDeclarators(replacement);
  declarators.accept(visitor);
  assert.deepEqual(visitor.calls, [
    ["declaration", declaration],
    ["declarator", replacement],
    ["declarators", declarators],
  ]);

  const noAnnotation = new FieldDeclaration(
    0,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("plain"),
  );
  assert.equal(noAnnotation.getAnnotationReferences(), null);

  const nullType = new FieldDeclaration(
    0,
    null as unknown as typeof PrimitiveType.TYPE_INT,
    new FieldDeclarator("nullable"),
  );
  assert.equal(nullType.getType(), null);
  assert.equal(
    nullType.toString(),
    "FieldDeclaration{null FieldDeclarator{nullable}}",
  );
  assertJavaError(() => nullType.hashCode(), "NullPointerException");
  assertJavaError(
    () =>
      new FieldDeclaration(
        0,
        PrimitiveType.TYPE_INT,
        null as unknown as FieldDeclarator,
      ),
    "NullPointerException",
  );
});
