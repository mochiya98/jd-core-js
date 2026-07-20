import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import type { LocalVariableReference } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableReference.ts";
import { LocalVariableSet } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableSet.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { RootFrame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/RootFrame.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

const loader = {
  canLoad: () => false,
  load: () => null,
};

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class InspectableLocalVariableSet extends LocalVariableSet {
  public arrayLength(): number {
    return this.array.length;
  }

  public count(): number {
    return this.size;
  }

  public slot(index: number): AbstractLocalVariable | null {
    return this.array[index] ?? null;
  }
}

class RecordingObjectLocalVariable extends ObjectLocalVariable {
  public changeCount = 0;

  protected override fireChangeEvent(
    _typeBounds: Map<string, BaseType>,
  ): void {
    this.changeCount++;
  }
}

test("LocalVariableSet keeps descending offset chains and Java duplicate accounting", () => {
  const set = new InspectableLocalVariableSet();
  const low = new GenericLocalVariable(2, 10, new GenericType("L"), "low");
  const high = new GenericLocalVariable(2, 30, new GenericType("H"), "high");
  const middleA = new GenericLocalVariable(
    2,
    20,
    new GenericType("A"),
    "middleA",
  );
  const middleB = new GenericLocalVariable(
    2,
    20,
    new GenericType("B"),
    "middleB",
  );

  assert.equal(set.isEmpty(), true);
  set.add(2, low);
  set.add(2, high);
  set.add(2, middleA);
  set.add(2, middleB);

  assert.equal(set.count(), 4);
  assert.equal(set.slot(2), high);
  assert.equal(high.getNext(), middleB);
  assert.equal(middleB.getNext(), middleA);
  assert.equal(middleA.getNext(), low);
  assert.equal(low.getNext(), null);
  assert.equal(set.root(2), low);
  assert.equal(set.get(2, 35), high);
  assert.equal(set.get(2, 25), middleB);
  assert.equal(set.get(2, 20), middleB);
  assert.equal(set.get(2, 19), low);
  assert.equal(set.get(2, 9), null);

  assert.equal(set.remove(2, 25), middleB);
  assert.equal(middleB.getNext(), null);
  assert.equal(high.getNext(), middleA);
  assert.equal(set.count(), 3);
  assert.equal(set.remove(2, 100), high);
  assert.equal(high.getNext(), null);
  assert.equal(set.slot(2), middleA);

  const duplicateSet = new InspectableLocalVariableSet();
  const duplicate = new GenericLocalVariable(
    1,
    5,
    new GenericType("D"),
    "duplicate",
  );
  duplicateSet.add(1, duplicate);
  duplicateSet.add(1, duplicate);
  assert.equal(duplicateSet.slot(1), duplicate);
  assert.equal(duplicate.getNext(), null);
  assert.equal(duplicateSet.count(), 2);
  assert.equal(duplicateSet.remove(1, 5), duplicate);
  assert.equal(duplicateSet.slot(1), null);
  assert.equal(duplicateSet.count(), 1);
  assert.equal(duplicateSet.isEmpty(), false);
});

test("LocalVariableSet grows by Java int arithmetic and preserves lookup failures", () => {
  const set = new InspectableLocalVariableSet();
  const grown = new GenericLocalVariable(
    12,
    1,
    new GenericType("G"),
    "grown",
  );

  set.add(12, grown);
  assert.equal(set.arrayLength(), 24);
  assert.equal(set.get(12, 1), grown);
  assert.equal(set.root(23), null);
  assert.equal(set.get(0x1_0000_000c, 1), grown);

  assertJavaError(
    () => set.add(-1, new GenericLocalVariable(-1, 0, new GenericType("N"))),
    "ArrayIndexOutOfBoundsException",
  );
  assertJavaError(() => set.root(-1), "ArrayIndexOutOfBoundsException");
  assertJavaError(() => set.get(-1, 0), "ArrayIndexOutOfBoundsException");
  assertJavaError(() => set.remove(-1, 0), "ArrayIndexOutOfBoundsException");
  assertJavaError(
    () => set.update(-1, 0, ObjectType.TYPE_OBJECT),
    "ArrayIndexOutOfBoundsException",
  );
  assertJavaError(
    () =>
      set.add(
        0x4000_0000,
        new GenericLocalVariable(0, 0, new GenericType("Huge")),
      ),
    "NegativeArraySizeException",
  );
});

test("LocalVariableSet object updates mutate type directly and generic updates replace only the node", () => {
  const typeMaker = new TypeMaker(loader);
  const set = new InspectableLocalVariableSet();
  const firstType = new ObjectType("a/A", "a.A", "A");
  const secondType = new ObjectType("b/B", "b.B", "B");
  const objectVariable = new RecordingObjectLocalVariable(
    typeMaker,
    1,
    4,
    firstType,
    "value",
  );

  set.add(1, objectVariable);
  set.update(1, 4, secondType);
  assert.equal(objectVariable.getType(), secondType);
  assert.equal(objectVariable.changeCount, 0);
  set.update(1, 99, firstType);
  assert.equal(objectVariable.getType(), secondType);

  const wrongKind = new GenericLocalVariable(
    2,
    3,
    new GenericType("T"),
    "wrong",
  );
  set.add(2, wrongKind);
  assertJavaError(
    () => set.update(2, 3, ObjectType.TYPE_OBJECT),
    "ClassCastException",
  );

  const replacementSet = new InspectableLocalVariableSet();
  const original = new ObjectLocalVariable(
    typeMaker,
    3,
    0,
    firstType,
    "original",
    false,
  );
  const reference: LocalVariableReference<AbstractLocalVariable> = {
    getLocalVariable: () => original,
    setLocalVariable() {},
  };
  const formerFrame = new RootFrame();
  original.setFrame(formerFrame);
  original.addReference(reference);
  replacementSet.add(3, original);

  const genericType = new GenericType("R", 2);
  replacementSet.update(3, 0, genericType);
  const replacement = replacementSet.get(3, 0);
  assert.ok(replacement instanceof GenericLocalVariable);
  assert.notEqual(replacement, original);
  assert.equal(replacement.getType(), genericType);
  assert.equal(replacement.getName(), "original");
  assert.equal(replacement.isDeclared(), true);
  assert.equal(replacement.getFrame(), null);
  assert.equal(replacement.getReferences().isEmpty(), true);
  assert.equal(original.isDeclared(), false);
  assert.equal(original.getFrame(), formerFrame);
  assert.equal(original.getReferences().get(0), reference);

  const nextSet = new InspectableLocalVariableSet();
  const tail = new GenericLocalVariable(4, 0, new GenericType("Tail"), "tail");
  const replacedHead = new GenericLocalVariable(
    4,
    5,
    new GenericType("Head"),
    "head",
  );
  nextSet.add(4, tail);
  nextSet.add(4, replacedHead);
  nextSet.update(4, 5, new GenericType("New"));
  const newHead = nextSet.get(4, 5);
  assert.ok(newHead instanceof GenericLocalVariable);
  assert.notEqual(newHead, replacedHead);
  assert.equal(newHead.getNext(), tail);
  assert.equal(replacedHead.getNext(), tail);
});

test("LocalVariableSet initializes offset-zero roots in reverse slot order", () => {
  const set = new InspectableLocalVariableSet();
  const rootFrame = new RootFrame();
  const existing = new GenericLocalVariable(
    1,
    9,
    new GenericType("Existing"),
    "existing",
  );
  const highSlot = new GenericLocalVariable(
    1,
    0,
    new GenericType("High"),
    "highSlot",
  );
  const lowSlot = new GenericLocalVariable(
    1,
    0,
    new GenericType("Low"),
    "lowSlot",
  );
  const retained = new GenericLocalVariable(
    5,
    2,
    new GenericType("Retained"),
    "retained",
  );

  rootFrame.addLocalVariable(existing);
  set.add(7, highSlot);
  set.add(3, lowSlot);
  set.add(5, retained);

  const cache = set.initialize(rootFrame);
  assert.equal(cache.length, 10);
  assert.equal(cache[7], highSlot);
  assert.equal(cache[3], lowSlot);
  assert.equal(cache[5], null);
  assert.equal(rootFrame.getLocalVariable(1), lowSlot);
  assert.equal(lowSlot.getNext(), highSlot);
  assert.equal(highSlot.getNext(), existing);
  assert.equal(lowSlot.getFrame(), rootFrame);
  assert.equal(highSlot.getFrame(), rootFrame);
  assert.equal(set.slot(7), null);
  assert.equal(set.slot(3), null);
  assert.equal(set.slot(5), retained);
  assert.equal(set.count(), 1);
  assert.equal(set.isEmpty(), false);

  const grownSet = new InspectableLocalVariableSet();
  const grownRoot = new GenericLocalVariable(
    2,
    0,
    new GenericType("Grown"),
    "grownRoot",
  );
  grownSet.add(12, grownRoot);
  const grownCache = grownSet.initialize(new RootFrame());
  assert.equal(grownCache.length, 24);
  assert.equal(grownCache[12], grownRoot);
  assert.equal(grownSet.isEmpty(), true);
});

class MisreportingGenericLocalVariable extends GenericLocalVariable {
  public override getFromOffset(): number {
    return -1000;
  }

  public override getName(): string {
    return "reported";
  }
}

test("LocalVariableSet reads Java protected state directly rather than virtual getters", () => {
  const set = new InspectableLocalVariableSet();
  const variable = new MisreportingGenericLocalVariable(
    6,
    10,
    new GenericType("Original"),
    "actual",
  );
  const lower = new GenericLocalVariable(
    6,
    5,
    new GenericType("Lower"),
    "lower",
  );

  set.add(6, variable);
  set.add(6, lower);
  assert.equal(set.get(6, 10), variable);
  assert.equal(set.root(6), lower);

  const replacementType = new GenericType("Replacement");
  set.update(6, 10, replacementType);
  const replacement = set.get(6, 10);
  assert.ok(replacement instanceof GenericLocalVariable);
  assert.notEqual(replacement, variable);
  assert.equal(replacement.getFromOffset(), 10);
  assert.equal(replacement.getName(), "actual");
  assert.equal(replacement.getType(), replacementType);
});
