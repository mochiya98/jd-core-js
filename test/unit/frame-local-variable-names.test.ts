import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import type { LocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableVisitor.ts";

class ProbeLocalVariable extends AbstractLocalVariable {
  public constructor(
    index: number,
    type: Type,
    name: string | null = null,
  ) {
    super(index, 1, name);
    this.type = type;
  }

  private readonly type: Type;

  public override getType(): Type {
    return this.type;
  }

  public override getDimension(): number {
    return this.type.getDimension();
  }

  public override accept(_visitor: LocalVariableVisitor): void {}

  public override isAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    _value: Type | AbstractLocalVariable,
  ): boolean {
    return false;
  }

  public override typeOnRight(
    _typeBounds: Map<string, BaseType>,
    _type: Type,
  ): void {}

  public override typeOnLeft(
    _typeBounds: Map<string, BaseType>,
    _type: Type,
  ): void {}

  public override variableOnRight(
    _typeBounds: Map<string, BaseType>,
    _variable: AbstractLocalVariable,
  ): void {}

  public override variableOnLeft(
    _typeBounds: Map<string, BaseType>,
    _variable: AbstractLocalVariable,
  ): void {}
}

class InspectableFrame extends Frame {
  public setExceptionVariable(variable: AbstractLocalVariable): void {
    this.setExceptionLocalVariable(variable);
  }

  public static compare(
    left: AbstractLocalVariable,
    right: AbstractLocalVariable,
  ): number {
    return this.ABSTRACT_LOCAL_VARIABLE_COMPARATOR.compare(left, right);
  }

  public static comparatorEquals(value: unknown): boolean {
    return this.ABSTRACT_LOCAL_VARIABLE_COMPARATOR.equals(value);
  }
}

class RecordingFrame extends InspectableFrame {
  private readonly id: string;
  private readonly visits: string[];

  public constructor(parent: Frame, id: string, visits: string[]) {
    super(parent, null);
    this.id = id;
    this.visits = visits;
  }

  public override createNames(parentNames: Set<string>): void {
    this.visits.push(this.id);
    super.createNames(parentNames);
  }
}

function add(
  frame: Frame,
  index: number,
  type: Type,
  name: string | null = null,
): ProbeLocalVariable {
  const variable = new ProbeLocalVariable(index, type, name);
  frame.addLocalVariable(variable);
  return variable;
}

test("Frame.createNames preserves Java naming, equality, ownership, and traversal", () => {
  const visits: string[] = [];
  const frame = new InspectableFrame(null, null);
  const parentNames = new Set(["i", "str", "bool", "arrayOfThing", "parent"]);

  const int0 = add(frame, 0, PrimitiveType.TYPE_INT);
  const int1 = add(frame, 1, PrimitiveType.TYPE_INT);
  const thing0 = add(frame, 2, new ObjectType("p/Thing", "p.Thing", "Thing"));
  const thing1 = add(frame, 3, new ObjectType("p/Thing", "p.Thing", "Thing"));
  const duplicateKept = add(frame, 4, new GenericType("E"), "duplicate");
  const duplicateCleared = add(frame, 5, new GenericType("F"), "duplicate");
  const string = add(frame, 6, ObjectType.TYPE_STRING);
  const boxedBoolean = add(frame, 7, ObjectType.TYPE_BOOLEAN);
  const clazz = add(frame, 8, ObjectType.TYPE_CLASS);
  const keyword = add(frame, 9, new ObjectType("p/Int", "p.Int", "Int"));
  const array = add(
    frame,
    10,
    new ObjectType("p/Thing", "p.Thing", "Thing", 1),
  );
  const unicodeArray = add(
    frame,
    11,
    new ObjectType("p/Sharp", "p.Sharp", "ßeta", 1),
  );
  const rootChildType = add(frame, 12, new GenericType("Child"));
  const exception = new ProbeLocalVariable(
    -1,
    ObjectType.TYPE_EXCEPTION,
    "supplied",
  );
  frame.setExceptionVariable(exception);

  const firstChild = new RecordingFrame(frame, "first", visits);
  const secondChild = new RecordingFrame(frame, "second", visits);
  const firstChildVariable = add(firstChild, 0, new GenericType("Child"));
  const secondChildVariable = add(secondChild, 0, new GenericType("Child"));
  frame.addChild(firstChild);
  frame.addChild(secondChild);

  frame.createNames(parentNames);

  assert.deepEqual([...parentNames], ["i", "str", "bool", "arrayOfThing", "parent"]);
  assert.deepEqual(
    [
      int0,
      int1,
      thing0,
      thing1,
      duplicateKept,
      duplicateCleared,
      string,
      boxedBoolean,
      clazz,
      keyword,
      array,
      unicodeArray,
      rootChildType,
      exception,
      firstChildVariable,
      secondChildVariable,
    ].map((variable) => variable.getName()),
    [
      "j",
      "k",
      "thing1",
      "thing2",
      "duplicate",
      "f",
      "str1",
      "bool1",
      "clazz",
      "int_",
      "arrayOfThing1",
      "arrayOfßeta",
      "child",
      "exception",
      "child1",
      "child1",
    ],
  );
  assert.deepEqual(visits, ["first", "second"]);
});

test("Frame.createNames preserves primitive candidates and numeric suffixes", () => {
  const frame = new InspectableFrame(null, null);
  const integers = Array.from({ length: 6 }, (_, index) =>
    add(frame, index, PrimitiveType.TYPE_INT),
  );
  const primitives = [
    PrimitiveType.TYPE_BYTE,
    PrimitiveType.TYPE_CHAR,
    PrimitiveType.TYPE_DOUBLE,
    PrimitiveType.TYPE_FLOAT,
    PrimitiveType.TYPE_LONG,
    PrimitiveType.TYPE_SHORT,
    PrimitiveType.TYPE_BOOLEAN,
  ].map((type, offset) => add(frame, 10 + offset, type));

  frame.createNames(new Set());

  assert.deepEqual(
    integers.map((variable) => variable.getName()),
    ["i", "j", "k", "m", "n", "i1"],
  );
  assert.deepEqual(
    primitives.map((variable) => variable.getName()),
    ["b", "c", "d", "f", "l", "s", "bool"],
  );
});

test("Frame comparator uses signed Java int subtraction and never equals", () => {
  const maximum = new ProbeLocalVariable(0x7fff_ffff, new GenericType("A"));
  const negativeOne = new ProbeLocalVariable(-1, new GenericType("B"));
  const minimum = new ProbeLocalVariable(-0x8000_0000, new GenericType("C"));
  const one = new ProbeLocalVariable(1, new GenericType("D"));

  assert.equal(InspectableFrame.compare(maximum, negativeOne), -0x8000_0000);
  assert.equal(InspectableFrame.compare(minimum, one), 0x7fff_ffff);
  assert.equal(InspectableFrame.comparatorEquals(null), false);
  assert.equal(InspectableFrame.comparatorEquals({}), false);
});
