import assert from "node:assert/strict";
import test from "node:test";

import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { AbstractNopReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/AbstractNopReferenceVisitor.ts";
import { ElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValue.ts";
import { ElementValueArrayInitializerElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValueArrayInitializerElementValue.ts";
import { ElementValuePair } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePair.ts";
import { ElementValuePairs } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePairs.ts";
import { ElementValues } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValues.ts";
import { ExpressionElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ExpressionElementValue.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class TrackingVisitor extends AbstractNopReferenceVisitor {
  public readonly calls: Array<[string, Reference]> = [];

  public override visitExpressionElementValue(reference: Reference): void {
    this.calls.push(["expression", reference]);
  }

  public override visitElementValueArrayInitializerElementValue(reference: Reference): void {
    this.calls.push(["array", reference]);
  }

  public override visitElementValues(reference: Reference): void {
    this.calls.push(["values", reference]);
  }

  public override visitElementValuePair(reference: Reference): void {
    this.calls.push(["pair", reference]);
  }

  public override visitElementValuePairs(reference: Reference): void {
    this.calls.push(["pairs", reference]);
  }
}

test("ElementValue constants and single-node defaults match Java", () => {
  assert.deepEqual(
    [
      ElementValue.EV_UNKNOWN,
      ElementValue.EV_PRIMITIVE_TYPE,
      ElementValue.EV_ENUM_CONST_VALUE,
      ElementValue.EV_CLASS_INFO,
      ElementValue.EV_ANNOTATION_VALUE,
      ElementValue.EV_ARRAY_VALUE,
    ],
    [0, 1, 2, 3, 4, 5],
  );

  const value = new ExpressionElementValue(new StringConstantExpression("alpha"));
  assert.equal(value.isList(), false);
  assert.equal(value.getFirst(), value);
  assert.equal(value.getLast(), value);
  assert.equal(value.size(), 1);
  assertJavaError(() => value.getList(), "UnsupportedOperationException");

  const iterator = value.iterator();
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), value);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
  assert.deepEqual([...value], [value]);
});

test("element-value wrappers preserve nullable identity, mutation, text, and dispatch", () => {
  const firstExpression = new StringConstantExpression("alpha");
  const secondExpression = new StringConstantExpression("beta");
  const expressionValue = new ExpressionElementValue(firstExpression);
  const emptyArrayValue = new ElementValueArrayInitializerElementValue();
  const singleArrayValue = new ElementValueArrayInitializerElementValue(expressionValue);
  const visitor = new TrackingVisitor();

  assert.equal(expressionValue.getExpression(), firstExpression);
  expressionValue.setExpression(secondExpression);
  assert.equal(expressionValue.getExpression(), secondExpression);
  assert.equal(
    expressionValue.toString(),
    'ExpressionElementValue{StringConstantExpression{"beta"}}',
  );

  assert.equal(emptyArrayValue.getElementValueArrayInitializer(), null);
  assert.equal(
    emptyArrayValue.toString(),
    "ElementValueArrayInitializerElementValue{null}",
  );
  assert.equal(singleArrayValue.getElementValueArrayInitializer(), expressionValue);
  assert.equal(
    singleArrayValue.toString(),
    'ElementValueArrayInitializerElementValue{ExpressionElementValue{StringConstantExpression{"beta"}}}',
  );

  expressionValue.accept(visitor);
  emptyArrayValue.accept(visitor);
  assert.deepEqual(visitor.calls, [
    ["expression", expressionValue],
    ["array", emptyArrayValue],
  ]);
});

test("ElementValues preserves disabled-assertion constructors and DefaultList behavior", () => {
  const first = new ExpressionElementValue(new StringConstantExpression("alpha"));
  const second = new ExpressionElementValue(new StringConstantExpression("beta"));
  const empty = new ElementValues();
  const capacity = new ElementValues(2);
  const zeroCollection = new ElementValues([]);
  const oneCollection = new ElementValues([first]);
  const source = [first, second];
  const values = new ElementValues(source);
  const visitor = new TrackingVisitor();

  source.push(new ExpressionElementValue(new StringConstantExpression("later")));

  assert.equal(empty.size(), 0);
  assert.equal(capacity.size(), 0);
  assert.equal(zeroCollection.size(), 0);
  assert.equal(oneCollection.size(), 1);
  assert.equal(values.size(), 2);
  assert.equal(values.isList(), true);
  assert.equal(values.getList(), values);
  assert.equal(values.getFirst(), first);
  assert.equal(values.getLast(), second);
  assert.deepEqual(values.toArray(), [first, second]);
  assert.equal(
    values.toString(),
    'ElementValues{[ExpressionElementValue{StringConstantExpression{"alpha"}}, ExpressionElementValue{StringConstantExpression{"beta"}}]}',
  );

  const iterator = values.iterator();
  assert.equal(iterator.next(), first);
  values.add(first);
  assertJavaError(() => iterator.next(), "ConcurrentModificationException");

  values.accept(visitor);
  assert.deepEqual(visitor.calls, [["values", values]]);
  assertJavaError(() => new ElementValues(-1), "IllegalArgumentException");
  assertJavaError(
    () => new ElementValues(null as unknown as Iterable<ElementValue>),
    "NullPointerException",
  );
});

test("ElementValuePair and ElementValuePairs preserve identity, list behavior, text, and dispatch", () => {
  const value = new ExpressionElementValue(new StringConstantExpression("alpha"));
  const pair = new ElementValuePair("name", value);
  const nullPair = new ElementValuePair(null, null);
  const empty = new ElementValuePairs();
  const capacity = new ElementValuePairs(2);
  const pairs = new ElementValuePairs([pair, nullPair]);
  const visitor = new TrackingVisitor();

  assert.equal(pair.getName(), "name");
  assert.equal(pair.getElementValue(), value);
  assert.equal(
    pair.toString(),
    'ElementValuePair{name=name, elementValue=ExpressionElementValue{StringConstantExpression{"alpha"}}}',
  );
  assert.equal(nullPair.toString(), "ElementValuePair{name=null, elementValue=null}");
  assert.equal(pair.isList(), false);
  assert.equal(pair.getFirst(), pair);
  assert.equal(pair.getLast(), pair);
  assert.equal(pair.size(), 1);

  assert.equal(empty.size(), 0);
  assert.equal(capacity.size(), 0);
  assert.equal(pairs.isList(), true);
  assert.equal(pairs.getList(), pairs);
  assert.deepEqual(pairs.toArray(), [pair, nullPair]);
  assert.equal(
    pairs.toString(),
    'ElementValuePairs{[ElementValuePair{name=name, elementValue=ExpressionElementValue{StringConstantExpression{"alpha"}}}, ElementValuePair{name=null, elementValue=null}]}',
  );

  pair.accept(visitor);
  pairs.accept(visitor);
  assert.deepEqual(visitor.calls, [
    ["pair", pair],
    ["pairs", pairs],
  ]);

  assertJavaError(() => new ElementValuePairs(-1), "IllegalArgumentException");
  assertJavaError(
    () => new ElementValuePairs(null as unknown as Iterable<ElementValuePair>),
    "NullPointerException",
  );
});
