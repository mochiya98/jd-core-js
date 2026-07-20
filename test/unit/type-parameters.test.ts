import assert from "node:assert/strict";
import test from "node:test";

import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameterWithTypeBounds } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import type { TypeParameterVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameterVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

function createTrackingVisitor(
  calls: string[],
  values: BaseTypeParameter[],
): TypeParameterVisitor {
  return {
    visitTypeParameter: (value) => {
      calls.push("parameter");
      values.push(value);
    },
    visitTypeParameterWithTypeBounds: (value) => {
      calls.push("bounded");
      values.push(value);
    },
    visitTypeParameters: (value) => {
      calls.push("parameters");
      values.push(value);
    },
  };
}

test("TypeParameter preserves identifier, Base defaults, text, and dispatch", () => {
  const parameter = new TypeParameter("T");
  const iterator = parameter.iterator();
  const calls: string[] = [];
  const values: BaseTypeParameter[] = [];

  assert.equal(parameter.getIdentifier(), "T");
  assert.equal(parameter.isList(), false);
  assert.equal(parameter.getFirst(), parameter);
  assert.equal(parameter.getLast(), parameter);
  assert.equal(parameter.size(), 1);
  assertJavaError(() => parameter.getList(), "UnsupportedOperationException");
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), parameter);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
  assert.deepEqual([...parameter], [parameter]);
  assert.equal(parameter.toString(), "TypeParameter{identifier=T}");

  parameter.accept(createTrackingVisitor(calls, values));
  assert.deepEqual(calls, ["parameter"]);
  assert.deepEqual(values, [parameter]);

  const nullIdentifier = new TypeParameter(null as unknown as string);
  assert.equal(nullIdentifier.getIdentifier(), null);
  assert.equal(nullIdentifier.toString(), "TypeParameter{identifier=null}");
});

test("TypeParameterWithTypeBounds preserves identifier and bounds identity", () => {
  const bounds = ObjectType.TYPE_STRING;
  const parameter = new TypeParameterWithTypeBounds("T", bounds);
  const calls: string[] = [];
  const values: BaseTypeParameter[] = [];

  assert.equal(parameter.getIdentifier(), "T");
  assert.equal(parameter.getTypeBounds(), bounds);
  assert.equal(parameter.getFirst(), parameter);
  assert.equal(
    parameter.toString(),
    `TypeParameter{identifier=T, typeBounds=${String(bounds)}}`,
  );

  parameter.accept(createTrackingVisitor(calls, values));
  assert.deepEqual(calls, ["bounded"]);
  assert.deepEqual(values, [parameter]);

  const nullBounds = new TypeParameterWithTypeBounds("N", null);
  assert.equal(nullBounds.getTypeBounds(), null);
  assert.equal(
    nullBounds.toString(),
    "TypeParameter{identifier=N, typeBounds=null}",
  );
});

test("TypeParameters preserves every constructor and DefaultList behavior", () => {
  const first = new TypeParameter("T");
  const second = new TypeParameter("U");
  const third = new TypeParameter("V");
  const source = [first, second];
  const empty = new TypeParameters();
  const withCapacity = new TypeParameters(4);
  const fromCollection = new TypeParameters(source);
  const oneFromCollection = new TypeParameters([first]);
  const oneFromVarargs = new TypeParameters(first);
  const fromVarargs = new TypeParameters(first, second, third);

  source[0] = third;

  assert.equal(empty.size(), 0);
  assert.equal(withCapacity.size(), 0);
  assert.deepEqual(fromCollection.toArray(), [first, second]);
  assert.deepEqual(oneFromCollection.toArray(), [first]);
  assert.deepEqual(oneFromVarargs.toArray(), [first]);
  assert.deepEqual(fromVarargs.toArray(), [first, second, third]);
  assert.equal(fromCollection.isList(), true);
  assert.equal(fromCollection.getFirst(), first);
  assert.equal(fromCollection.getLast(), second);
  assert.equal(fromCollection.getList(), fromCollection);
  assert.equal(fromCollection.set(1, third), second);
  assert.equal(fromCollection.add(second), true);
  assert.equal(fromCollection.remove(0), first);
  assert.deepEqual(fromCollection.toArray(), [third, second]);

  assertJavaError(() => new TypeParameters(-1), "IllegalArgumentException");
  assertJavaError(
    () =>
      new TypeParameters(
        null as unknown as Iterable<TypeParameter>,
      ),
    "NullPointerException",
  );
});

test("TypeParameters preserves exact text, failure timing, and visitor dispatch", () => {
  const first = new TypeParameter("T");
  const second = new TypeParameter("U");
  const parameters = new TypeParameters(first, second);
  const calls: string[] = [];
  const values: BaseTypeParameter[] = [];

  assert.equal(
    parameters.toString(),
    "TypeParameter{identifier=T} & TypeParameter{identifier=U}",
  );
  assert.equal(
    new TypeParameters(first).toString(),
    "TypeParameter{identifier=T}",
  );
  assertJavaError(() => new TypeParameters().toString(), "IndexOutOfBoundsException");
  assertJavaError(
    () =>
      new TypeParameters([
        null as unknown as TypeParameter,
        second,
      ]).toString(),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      new TypeParameters([
        first,
        null as unknown as TypeParameter,
      ]).toString(),
    "NullPointerException",
  );

  parameters.accept(createTrackingVisitor(calls, values));
  assert.deepEqual(calls, ["parameters"]);
  assert.deepEqual(values, [parameters]);
});
