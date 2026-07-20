import assert from "node:assert/strict";
import test from "node:test";

import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { AbstractNopReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/AbstractNopReferenceVisitor.ts";
import { AnnotationElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationElementValue.ts";
import { AnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReference.ts";
import { AnnotationReferences } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReferences.ts";
import type { BaseAnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/BaseAnnotationReference.ts";
import { BaseElementValuePair } from "../../src/org/jd/core/v1/model/javasyntax/reference/BaseElementValuePair.ts";
import { ElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValue.ts";
import { ElementValuePair } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePair.ts";
import { ElementValuePairs } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePairs.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import type { ReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/ReferenceVisitor.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class DeterministicElementValue extends ElementValue {
  private readonly value: number;

  public constructor(value: number) {
    super();
    this.value = value;
  }

  public equals(other: unknown): boolean {
    return other instanceof DeterministicElementValue && this.value === other.value;
  }

  public hashCode(): number {
    return this.value | 0;
  }

  public accept(_visitor: ReferenceVisitor): void {}

  public override toString(): string {
    return `Value{${this.value}}`;
  }
}

class DeterministicElementValuePair extends BaseElementValuePair {
  private readonly value: number;

  public constructor(value: number) {
    super();
    this.value = value;
  }

  public equals(other: unknown): boolean {
    return other instanceof DeterministicElementValuePair && this.value === other.value;
  }

  public hashCode(): number {
    return this.value | 0;
  }

  public accept(_visitor: ReferenceVisitor): void {}
}

class TrackingVisitor extends AbstractNopReferenceVisitor {
  public readonly calls: Array<[string, Reference]> = [];

  public override visitAnnotationReference(reference: Reference): void {
    this.calls.push(["reference", reference]);
  }

  public override visitAnnotationElementValue(reference: Reference): void {
    this.calls.push(["element", reference]);
  }

  public override visitAnnotationReferences(reference: Reference): void {
    this.calls.push(["references", reference]);
  }
}

function annotationHash(
  type: ObjectType,
  elementValueHash: number,
  elementValuePairsHash: number,
): number {
  let result = (970_748_295 + type.hashCode()) | 0;
  result = (Math.imul(31, result) + elementValueHash) | 0;
  return (Math.imul(31, result) + elementValuePairsHash) | 0;
}

test("AnnotationReference preserves constructor forms, nullable identity, equality, hashes, and dispatch", () => {
  const type = new ObjectType("pkg/Marker", "pkg.Marker", "Marker");
  const equalType = new ObjectType("pkg/Marker", "other.Marker", "Other");
  const value = new DeterministicElementValue(17);
  const equalValue = new DeterministicElementValue(17);
  const pair = new DeterministicElementValuePair(23);
  const equalPair = new DeterministicElementValuePair(23);
  const noValues = new AnnotationReference(type);
  const withValue = new AnnotationReference(type, value);
  const withPair = new AnnotationReference(type, pair);
  const visitor = new TrackingVisitor();

  assert.equal(noValues.getType(), type);
  assert.equal(noValues.getElementValue(), null);
  assert.equal(noValues.getElementValuePairs(), null);
  assert.equal(withValue.getElementValue(), value);
  assert.equal(withValue.getElementValuePairs(), null);
  assert.equal(withPair.getElementValue(), null);
  assert.equal(withPair.getElementValuePairs(), pair);

  assert.equal(withValue.equals(new AnnotationReference(equalType, equalValue)), true);
  assert.equal(withPair.equals(new AnnotationReference(equalType, equalPair)), true);
  assert.equal(withValue.equals(new AnnotationReference(equalType, new DeterministicElementValue(18))), false);
  assert.equal(withValue.equals(null), false);
  assert.equal(withValue.equals(withValue), true);
  assert.equal(withValue.hashCode(), annotationHash(type, 17, 0));
  assert.equal(withPair.hashCode(), annotationHash(type, 0, 23));

  const nullType = new AnnotationReference(null as unknown as ObjectType, value);
  assert.equal(nullType.equals(nullType), true);
  assert.equal(
    nullType.equals(
      new AnnotationReference(
        null as unknown as ObjectType,
        new DeterministicElementValue(18),
      ),
    ),
    false,
  );
  assertJavaError(
    () =>
      nullType.equals(
        new AnnotationReference(
          null as unknown as ObjectType,
          new DeterministicElementValue(17),
        ),
      ),
    "NullPointerException",
  );
  assertJavaError(() => nullType.hashCode(), "NullPointerException");

  noValues.accept(visitor);
  assert.deepEqual(visitor.calls, [["reference", noValues]]);

  const base: BaseAnnotationReference = withValue;
  assert.equal(base, withValue);
});

test("AnnotationReference distinguishes built-in element values and pair collections", () => {
  const type = new ObjectType("pkg/Marker", "pkg.Marker", "Marker");
  const value = new DeterministicElementValue(1);
  const pair = new ElementValuePair("name", value);
  const pairs = new ElementValuePairs([pair]);
  const withValue = new AnnotationReference(type, value);
  const withPairs = new AnnotationReference(type, pairs);
  const withNull = new AnnotationReference(type, null as unknown as ElementValue);

  assert.equal(withValue.getElementValue(), value);
  assert.equal(withValue.getElementValuePairs(), null);
  assert.equal(withPairs.getElementValue(), null);
  assert.equal(withPairs.getElementValuePairs(), pairs);
  assert.equal(
    new AnnotationReference(type, new ElementValuePairs()).equals(
      new AnnotationReference(type, new ElementValuePairs()),
    ),
    true,
  );
  assert.equal(new ElementValuePairs().hashCode(), 1);
  assert.equal(withNull.getElementValue(), null);
  assert.equal(withNull.getElementValuePairs(), null);
});

test("AnnotationElementValue copies collaborators and preserves ElementValue single-node behavior", () => {
  const type = new ObjectType("pkg/Nested", "pkg.Nested", "Nested");
  const value = new DeterministicElementValue(5);
  const source = new AnnotationReference(type, value);
  const element = new AnnotationElementValue(source);
  const visitor = new TrackingVisitor();
  const typedElement: ElementValue = element;

  assert.equal(element.getType(), type);
  assert.equal(element.getElementValue(), value);
  assert.equal(element.getElementValuePairs(), null);
  assert.equal(element.equals(source), true);
  assert.equal(source.equals(element), true);
  assert.equal(element.hashCode(), source.hashCode());
  assert.equal(
    element.toString(),
    "AnnotationElementValue{type=ObjectType{pkg/Nested}, elementValue=Value{5}, elementValuePairs=null}",
  );

  assert.equal(typedElement.isList(), false);
  assert.equal(typedElement.getFirst(), element);
  assert.equal(typedElement.getLast(), element);
  assert.equal(typedElement.size(), 1);
  assertJavaError(() => typedElement.getList(), "UnsupportedOperationException");
  const iterator = typedElement.iterator();
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), element);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
  assert.deepEqual([...typedElement], [element]);

  element.accept(visitor);
  assert.deepEqual(visitor.calls, [["element", element]]);
  assertJavaError(
    () => new AnnotationElementValue(null as unknown as AnnotationReference),
    "NullPointerException",
  );
});

test("AnnotationReferences preserves DefaultList construction, value equality, hashes, text, mutation, and dispatch", () => {
  const first = new AnnotationReference(
    new ObjectType("pkg/First", "pkg.First", "First"),
    new DeterministicElementValue(1),
  );
  const equalFirst = new AnnotationReference(
    new ObjectType("pkg/First", "other.First", "Other"),
    new DeterministicElementValue(1),
  );
  const second = new AnnotationReference(
    new ObjectType("pkg/Second", "pkg.Second", "Second"),
    new DeterministicElementValue(2),
  );
  const source = [first, second];
  const empty = new AnnotationReferences();
  const capacity = new AnnotationReferences(2);
  const references = new AnnotationReferences(source);
  const equalReferences = new AnnotationReferences([equalFirst, second]);
  const equalDefaultList = new DefaultList([equalFirst, second]);
  const visitor = new TrackingVisitor();

  source.push(first);
  assert.equal(empty.size(), 0);
  assert.equal(capacity.size(), 0);
  assert.equal(references.size(), 2);
  assert.equal(references.isList(), true);
  assert.equal(references.getList(), references);
  assert.equal(references.getFirst(), first);
  assert.equal(references.getLast(), second);
  assert.deepEqual(references.toArray(), [first, second]);
  assert.equal(references.equals(equalReferences), true);
  assert.equal(references.equals(equalDefaultList), true);
  assert.equal(references.equals(new AnnotationReferences([second, first])), false);

  let expectedHash = 1;
  expectedHash = (Math.imul(31, expectedHash) + first.hashCode()) | 0;
  expectedHash = (Math.imul(31, expectedHash) + second.hashCode()) | 0;
  assert.equal(references.hashCode(), expectedHash);
  assert.equal(references.toString(), `[${String(first)}, ${String(second)}]`);

  const iterator = references.iterator();
  assert.equal(iterator.next(), first);
  references.add(first);
  assertJavaError(() => iterator.next(), "ConcurrentModificationException");

  references.accept(visitor);
  assert.deepEqual(visitor.calls, [["references", references]]);
  assertJavaError(() => new AnnotationReferences(-1), "IllegalArgumentException");
  assertJavaError(
    () => new AnnotationReferences(null as unknown as Iterable<AnnotationReference>),
    "NullPointerException",
  );
});
