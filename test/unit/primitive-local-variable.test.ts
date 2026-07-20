import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import type { LocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableVisitor.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";

const typeBounds = new Map<string, BaseType>();

class CustomPrimitiveType extends PrimitiveType {
  public constructor(
    name: string,
    flags: number,
    leftFlags = flags,
    rightFlags = flags,
  ) {
    super(name, flags, leftFlags, rightFlags);
  }
}

class ThrowingDimensionPrimitiveType extends CustomPrimitiveType {
  public override getDimension(): number {
    throw new Error("dimension must not be read with assertions disabled");
  }
}

class InspectablePrimitiveLocalVariable extends PrimitiveLocalVariable {
  public rawFlags(): number {
    return this.flags;
  }

  public setRawFlags(flags: number): void {
    this.flags = flags | 0;
  }

  public linkLeft(variable: AbstractLocalVariable): void {
    this.addVariableOnLeft(variable);
  }

  public linkRight(variable: AbstractLocalVariable): void {
    this.addVariableOnRight(variable);
  }

  public hasLeft(variable: AbstractLocalVariable): boolean {
    return this.variablesOnLeft?.has(variable) ?? false;
  }

  public hasRight(variable: AbstractLocalVariable): boolean {
    return this.variablesOnRight?.has(variable) ?? false;
  }
}

class ThrowingDimensionPrimitiveLocalVariable extends PrimitiveLocalVariable {
  public override getDimension(): number {
    throw new Error("dimension must not be read with assertions disabled");
  }
}

class RecordingLocalVariable extends AbstractLocalVariable {
  private readonly events: string[];

  public constructor(name: string, events: string[]) {
    super(0, 1, name);
    this.events = events;
  }

  public override getType(): GenericType {
    return new GenericType("T");
  }

  public override getDimension(): number {
    return 0;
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
    variable: AbstractLocalVariable,
  ): void {
    this.events.push(`${this.getName()}.right:${variable.getName()}`);
  }

  public override variableOnLeft(
    _typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void {
    this.events.push(`${this.getName()}.left:${variable.getName()}`);
  }
}

class PrimitiveLikeObjectType extends ObjectType {
  public override isPrimitiveType(): boolean {
    return true;
  }
}

function captureName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error) {
    assert.ok(error instanceof Error);
    return error.name;
  }
}

test("PrimitiveLocalVariable maps every exact and ambiguous flag set by identity", () => {
  const types = [
    PrimitiveType.TYPE_BOOLEAN,
    PrimitiveType.TYPE_CHAR,
    PrimitiveType.TYPE_FLOAT,
    PrimitiveType.TYPE_DOUBLE,
    PrimitiveType.TYPE_BYTE,
    PrimitiveType.TYPE_SHORT,
    PrimitiveType.TYPE_INT,
    PrimitiveType.TYPE_LONG,
    PrimitiveType.TYPE_VOID,
    PrimitiveType.MAYBE_CHAR_TYPE,
    PrimitiveType.MAYBE_SHORT_TYPE,
    PrimitiveType.MAYBE_BYTE_TYPE,
    PrimitiveType.MAYBE_BOOLEAN_TYPE,
    PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE,
    PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE,
    PrimitiveType.MAYBE_NEGATIVE_BOOLEAN_TYPE,
  ];

  for (const type of types) {
    const variable = new PrimitiveLocalVariable(3, 7, type, "value");
    assert.strictEqual(variable.getType(), type);
    assert.equal(variable.getDimension(), 0);
    assert.equal(variable.isPrimitiveLocalVariable(), true);
  }

  const fallback = new PrimitiveLocalVariable(
    1,
    2,
    new CustomPrimitiveType("unknown", 0),
    null,
  );
  assert.strictEqual(fallback.getType(), PrimitiveType.TYPE_INT);

  fallback.setType(PrimitiveType.TYPE_LONG);
  assert.strictEqual(fallback.getType(), PrimitiveType.TYPE_LONG);
});

test("PrimitiveLocalVariable copy construction widens byte, char, and short flags in Java order", () => {
  const cases: Array<[PrimitiveType, PrimitiveType]> = [
    [PrimitiveType.TYPE_BOOLEAN, PrimitiveType.TYPE_BOOLEAN],
    [PrimitiveType.TYPE_BYTE, PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE],
    [PrimitiveType.TYPE_CHAR, PrimitiveType.MAYBE_SHORT_TYPE],
    [PrimitiveType.TYPE_SHORT, PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE],
    [PrimitiveType.TYPE_INT, PrimitiveType.TYPE_INT],
    [PrimitiveType.TYPE_FLOAT, PrimitiveType.TYPE_FLOAT],
  ];

  for (const [sourceType, expectedType] of cases) {
    const source = new PrimitiveLocalVariable(1, 1, sourceType, "source");
    const copy = new PrimitiveLocalVariable(2, 5, source);
    assert.strictEqual(copy.getType(), expectedType);
    assert.equal(copy.getName(), null);
    assert.equal(copy.isDeclared(), false);
  }
});

test("PrimitiveLocalVariable text preserves flag order, null text, index, and next recursion", () => {
  const allFlags =
    PrimitiveType.FLAG_BOOLEAN |
    PrimitiveType.FLAG_CHAR |
    PrimitiveType.FLAG_FLOAT |
    PrimitiveType.FLAG_DOUBLE |
    PrimitiveType.FLAG_BYTE |
    PrimitiveType.FLAG_SHORT |
    PrimitiveType.FLAG_INT |
    PrimitiveType.FLAG_LONG |
    PrimitiveType.FLAG_VOID;
  const variable = new InspectablePrimitiveLocalVariable(
    -1,
    1,
    new CustomPrimitiveType("all", allFlags),
    null,
  );
  const next = new PrimitiveLocalVariable(
    2,
    1,
    PrimitiveType.TYPE_BOOLEAN,
    "next",
  );
  variable.setNext(next);

  assert.equal(
    variable.toString(),
    "PrimitiveLocalVariable{boolean char float double byte short int long void null, index=-1, next=PrimitiveLocalVariable{boolean next, index=2}}",
  );
});

test("PrimitiveLocalVariable type assignability and reductions use Java left/right masks", () => {
  const variable = new InspectablePrimitiveLocalVariable(
    0,
    1,
    PrimitiveType.MAYBE_BOOLEAN_TYPE,
    "value",
  );

  assert.equal(
    variable.isAssignableFrom(typeBounds, PrimitiveType.TYPE_BOOLEAN),
    true,
  );
  assert.equal(variable.isAssignableFrom(typeBounds, PrimitiveType.TYPE_INT), true);
  assert.equal(
    variable.isAssignableFrom(typeBounds, PrimitiveType.TYPE_FLOAT),
    false,
  );
  assert.equal(
    variable.isAssignableFrom(typeBounds, new ObjectType("I", 1)),
    false,
  );

  variable.typeOnRight(typeBounds, PrimitiveType.TYPE_BYTE);
  assert.strictEqual(variable.getType(), PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE);

  variable.setType(PrimitiveType.MAYBE_BOOLEAN_TYPE);
  variable.typeOnLeft(typeBounds, PrimitiveType.TYPE_INT);
  assert.strictEqual(variable.getType(), PrimitiveType.MAYBE_BYTE_TYPE);

  variable.typeOnRight(typeBounds, PrimitiveType.TYPE_FLOAT);
  assert.strictEqual(variable.getType(), PrimitiveType.MAYBE_BYTE_TYPE);

  const noDimensionRead = new ThrowingDimensionPrimitiveType(
    "byte",
    PrimitiveType.FLAG_BYTE,
    PrimitiveType.FLAG_BYTE,
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
  );
  variable.setType(PrimitiveType.MAYBE_BOOLEAN_TYPE);
  variable.typeOnRight(typeBounds, noDimensionRead);
  assert.strictEqual(variable.getType(), PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE);

  const fakePrimitive = new PrimitiveLikeObjectType("java/lang/Object", "java.lang.Object", "Object");
  assert.equal(
    captureName(() => variable.isAssignableFrom(typeBounds, fakePrimitive)),
    "ClassCastException",
  );
  assert.equal(
    captureName(() => variable.typeOnLeft(typeBounds, fakePrimitive)),
    "ClassCastException",
  );
});

test("PrimitiveLocalVariable fires linked variables left group before right group only after reduction", () => {
  const events: string[] = [];
  const variable = new InspectablePrimitiveLocalVariable(
    0,
    1,
    PrimitiveType.MAYBE_BOOLEAN_TYPE,
    "source",
  );
  const left1 = new RecordingLocalVariable("left1", events);
  const left2 = new RecordingLocalVariable("left2", events);
  const right = new RecordingLocalVariable("right", events);
  variable.linkLeft(left1);
  variable.linkLeft(left2);
  variable.linkRight(right);

  variable.typeOnRight(typeBounds, PrimitiveType.TYPE_BYTE);
  assert.deepEqual(events, [
    "left1.right:source",
    "left2.right:source",
    "right.left:source",
  ]);

  events.length = 0;
  variable.typeOnRight(typeBounds, PrimitiveType.TYPE_BYTE);
  assert.deepEqual(events, []);
});

test("PrimitiveLocalVariable variable relations reduce flags, retain links, and keep disabled assertions inert", () => {
  const target = new InspectablePrimitiveLocalVariable(
    0,
    1,
    PrimitiveType.MAYBE_BOOLEAN_TYPE,
    "target",
  );
  const right = new ThrowingDimensionPrimitiveLocalVariable(
    1,
    1,
    PrimitiveType.TYPE_BYTE,
    "right",
  );

  assert.equal(target.isAssignableFrom(typeBounds, right), true);
  target.variableOnRight(typeBounds, right);
  assert.strictEqual(target.getType(), PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE);
  assert.equal(target.hasRight(right), true);

  const leftTarget = new InspectablePrimitiveLocalVariable(
    2,
    1,
    PrimitiveType.MAYBE_BOOLEAN_TYPE,
    "leftTarget",
  );
  const left = new ThrowingDimensionPrimitiveLocalVariable(
    3,
    1,
    PrimitiveType.TYPE_INT,
    "left",
  );
  leftTarget.variableOnLeft(typeBounds, left);
  assert.strictEqual(leftTarget.getType(), PrimitiveType.MAYBE_BYTE_TYPE);
  assert.equal(leftTarget.hasLeft(left), true);

  const zero = new InspectablePrimitiveLocalVariable(
    4,
    1,
    PrimitiveType.TYPE_BOOLEAN,
    "zero",
  );
  zero.variableOnRight(
    typeBounds,
    new PrimitiveLocalVariable(5, 1, PrimitiveType.TYPE_INT, "int"),
  );
  assert.equal(zero.rawFlags(), 0);
  assert.strictEqual(zero.getType(), PrimitiveType.TYPE_INT);

  const generic = new GenericLocalVariable(6, 1, new GenericType("T"));
  const invalid = new InspectablePrimitiveLocalVariable(
    7,
    1,
    PrimitiveType.TYPE_INT,
    "invalid",
  );
  assert.equal(invalid.isAssignableFrom(typeBounds, generic), false);
  assert.equal(
    captureName(() => invalid.variableOnRight(typeBounds, generic)),
    "ClassCastException",
  );
  assert.equal(invalid.hasRight(generic), true);
});

test("PrimitiveLocalVariable uses raw unknown variable flags and exact visitor dispatch", () => {
  const target = new InspectablePrimitiveLocalVariable(
    0,
    1,
    PrimitiveType.TYPE_CHAR,
    "target",
  );
  const source = new InspectablePrimitiveLocalVariable(
    1,
    1,
    PrimitiveType.TYPE_INT,
    "source",
  );
  source.setRawFlags(PrimitiveType.FLAG_BOOLEAN | PrimitiveType.FLAG_CHAR);
  assert.equal(target.isAssignableFrom(typeBounds, source), true);

  let visited: unknown = null;
  const visitor: LocalVariableVisitor<unknown, unknown, PrimitiveLocalVariable> = {
    visitGenericLocalVariable() {},
    visitObjectLocalVariable() {},
    visitPrimitiveLocalVariable(variable) {
      visited = variable;
    },
  };
  target.accept(visitor);
  assert.strictEqual(visited, target);
});
