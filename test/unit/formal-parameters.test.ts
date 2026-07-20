import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import type { ReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/ReferenceVisitor.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class TestAnnotationReferences implements Reference {
  public accept(_visitor: ReferenceVisitor): void {}

  public toString(): string {
    return "@A";
  }
}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitFormalParameter(declaration: FormalParameter): void {
    this.calls.push(["parameter", declaration]);
  }

  public override visitFormalParameters(declarations: FormalParameters): void {
    this.calls.push(["parameters", declarations]);
  }
}

test("FormalParameter preserves constructors, mutation, base behavior, text, and dispatch", () => {
  const annotations = new TestAnnotationReferences();
  const plain = new FormalParameter(PrimitiveType.TYPE_INT, "value");
  const annotated = new FormalParameter(
    annotations,
    ObjectType.TYPE_STRING,
    "text",
  );
  const varargsType = ObjectType.TYPE_STRING.createType(1);
  const varargs = new FormalParameter(varargsType, true, "values");
  const annotatedVarargs = new FormalParameter(
    annotations,
    varargsType,
    true,
    "moreValues",
  );

  assert.equal(plain.getAnnotationReferences(), null);
  assert.equal(plain.isFinal(), false);
  assert.equal(plain.getType(), PrimitiveType.TYPE_INT);
  assert.equal(plain.isVarargs(), false);
  assert.equal(plain.getName(), "value");
  assert.equal(plain.toString(), "FormalParameter{PrimitiveType{primitive=int} value}");

  assert.equal(annotated.getAnnotationReferences(), annotations);
  assert.equal(annotated.getType(), ObjectType.TYPE_STRING);
  assert.equal(annotated.toString(), "FormalParameter{@A ObjectType{java/lang/String} text}");

  assert.equal(varargs.getType(), varargsType);
  assert.equal(varargs.isVarargs(), true);
  assert.equal(
    varargs.toString(),
    "FormalParameter{ObjectType{java/lang/String}... values}",
  );
  assert.equal(
    annotatedVarargs.toString(),
    "FormalParameter{@A ObjectType{java/lang/String}... moreValues}",
  );

  plain.setFinal(true);
  plain.setName("renamed");
  assert.equal(plain.isFinal(), true);
  assert.equal(plain.getName(), "renamed");
  assert.equal(plain.isList(), false);
  assert.equal(plain.getFirst(), plain);
  assert.equal(plain.getLast(), plain);
  assert.equal(plain.size(), 1);
  assertJavaError(() => plain.getList(), "UnsupportedOperationException");

  const iterator = plain.iterator();
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), plain);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");

  const visitor = new RecordingVisitor();
  plain.accept(visitor);
  assert.deepEqual(visitor.calls, [["parameter", plain]]);
});

test("FormalParameter preserves null text and varargs dimension failure timing", () => {
  const nullable = new FormalParameter(null, null);
  assert.equal(nullable.getType(), null);
  assert.equal(nullable.getName(), null);
  assert.equal(nullable.toString(), "FormalParameter{null null}");

  let observedDimension: number | null = null;
  const wrappingType = {
    getDimension: (): number => -2_147_483_648,
    createType: (dimension: number): Type => {
      observedDimension = dimension;
      return ObjectType.TYPE_STRING;
    },
    toString: (): string => "WrappingType",
  } as unknown as Type;
  assert.equal(
    new FormalParameter(wrappingType, true, "wrapped").toString(),
    "FormalParameter{ObjectType{java/lang/String}... wrapped}",
  );
  assert.equal(observedDimension, 2_147_483_647);

  const invalidVarargs = new FormalParameter(PrimitiveType.TYPE_INT, true, "values");
  assertJavaError(() => invalidVarargs.toString(), "NegativeArraySizeException");

  const nullVarargs = new FormalParameter(null, true, "values");
  assertJavaError(() => nullVarargs.toString(), "NullPointerException");
});

test("FormalParameters preserves disabled-assertion constructors, list behavior, and dispatch", () => {
  const first = new FormalParameter(PrimitiveType.TYPE_INT, "first");
  const second = new FormalParameter(ObjectType.TYPE_STRING, "second");
  const source = [first, second];
  const empty = new FormalParameters();
  const collection = new FormalParameters(source);
  const oneCollection = new FormalParameters([first]);
  const emptyCollection = new FormalParameters([]);
  const oneVarargs = new FormalParameters(first);
  const varargs = new FormalParameters(first, second);

  source[0] = second;

  assert.equal(empty.size(), 0);
  assert.equal(oneCollection.size(), 1);
  assert.equal(emptyCollection.size(), 0);
  assert.equal(oneVarargs.size(), 1);
  assert.deepEqual(collection.toArray(), [first, second]);
  assert.deepEqual(varargs.toArray(), [first, second]);
  assert.equal(collection.isList(), true);
  assert.equal(collection.getFirst(), first);
  assert.equal(collection.getLast(), second);
  assert.equal(collection.getList(), collection);
  assert.equal(
    collection.toString(),
    "[FormalParameter{PrimitiveType{primitive=int} first}, FormalParameter{ObjectType{java/lang/String} second}]",
  );

  const iterator = collection.iterator();
  assert.equal(iterator.next(), first);
  collection.add(new FormalParameter(PrimitiveType.TYPE_LONG, "third"));
  assertJavaError(() => iterator.next(), "ConcurrentModificationException");
  assertJavaError(
    () => new FormalParameters(null as unknown as Iterable<FormalParameter>),
    "NullPointerException",
  );

  const visitor = new RecordingVisitor();
  varargs.accept(visitor);
  assert.deepEqual(visitor.calls, [["parameters", varargs]]);
});

