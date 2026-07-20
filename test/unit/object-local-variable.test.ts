import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import type { LocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableVisitor.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

const typeBounds = new Map<string, BaseType>();
const loader = {
  canLoad: () => false,
  load: () => null,
};

class RecordingTypeMaker extends TypeMaker {
  public result = false;
  public readonly calls: string[] = [];

  public constructor() {
    super(loader);
  }

  public override isAssignable(
    _typeBounds: Map<string, BaseType>,
    left: ObjectType,
    right: ObjectType,
  ): boolean {
    this.calls.push(`${left.getInternalName()}<-${right.getInternalName()}`);
    return this.result;
  }
}

class InspectableObjectLocalVariable extends ObjectLocalVariable {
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

class RecordingLocalVariable extends AbstractLocalVariable {
  private readonly events: string[];
  private readonly type: Type;

  public constructor(
    name: string,
    events: string[],
    type: Type = new GenericType("T"),
  ) {
    super(0, 1, name);
    this.events = events;
    this.type = type;
  }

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

class ObjectLikeGenericType extends GenericType {
  public override isObjectType(): boolean {
    return true;
  }
}

class ThrowingDimensionObjectType extends ObjectType {
  public override getDimension(): number {
    throw new Error("dimension must not be read");
  }
}

class NullInternalNameObjectType extends ObjectType {
  public override getInternalName(): string {
    return null as unknown as string;
  }
}

class ChangingDimensionObjectType extends ObjectType {
  private reads = 0;

  public override getDimension(): number {
    this.reads += 1;
    return this.reads === 1 ? 1 : -1;
  }
}

function parameterized(internalName: string, name: string): ObjectType {
  return new ObjectType(
    internalName,
    internalName.replaceAll("/", "."),
    name,
    ObjectType.TYPE_STRING,
  );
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

test("ObjectLocalVariable constructors retain identity, declared overrides, and copy only the source type", () => {
  const typeMaker = new RecordingTypeMaker();
  const source = new ObjectLocalVariable(
    typeMaker,
    -1,
    0,
    ObjectType.TYPE_STRING,
    "source",
  );
  const explicit = new ObjectLocalVariable(
    typeMaker,
    2,
    9,
    ObjectType.TYPE_OBJECT,
    null,
    true,
  );
  const copyTypeMaker = new RecordingTypeMaker();
  const copy = new ObjectLocalVariable(copyTypeMaker, 3, 4, source);

  assert.strictEqual(source.getType(), ObjectType.TYPE_STRING);
  assert.equal(source.getIndex(), -1);
  assert.equal(source.isDeclared(), true);
  assert.equal(explicit.isDeclared(), true);
  assert.equal(explicit.getName(), null);
  assert.strictEqual(copy.getType(), source.getType());
  assert.equal(copy.getName(), null);
  assert.equal(copy.isDeclared(), false);
  assert.equal(copy.getIndex(), 3);
});

test("ObjectLocalVariable delegates dimension and object visitor dispatch", () => {
  const variable = new ObjectLocalVariable(
    new RecordingTypeMaker(),
    3,
    7,
    new ObjectType("pkg/Value", "pkg.Value", "Value", 2),
    "value",
  );
  let visited: ObjectLocalVariable | null = null;

  variable.accept({
    visitGenericLocalVariable() {},
    visitObjectLocalVariable(localVariable) {
      visited = localVariable;
    },
    visitPrimitiveLocalVariable() {},
  });

  assert.equal(variable.getDimension(), 2);
  assert.strictEqual(visited, variable);
});

test("ObjectLocalVariable text uses the Java name fallback, array suffix, null text, and next recursion", () => {
  const typeMaker = new RecordingTypeMaker();
  const unnamed = new ObjectType(
    "pkg/Internal",
    "pkg.Internal",
    null as unknown as string,
    2,
  );
  const variable = new ObjectLocalVariable(typeMaker, -2, 1, unnamed, null);
  const next = new ObjectLocalVariable(
    typeMaker,
    5,
    1,
    ObjectType.TYPE_STRING,
    "next",
  );
  variable.setNext(next);

  assert.equal(
    variable.toString(),
    "ObjectLocalVariable{pkg/Internal[][] null, index=-2, next=ObjectLocalVariable{String next, index=5}}",
  );

  const changing = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    new ChangingDimensionObjectType("pkg/Bad", "pkg.Bad", "Bad"),
    "bad",
  );
  assert.equal(captureName(() => changing.toString()), "NegativeArraySizeException");
});

test("ObjectLocalVariable setType uses Java equality and fires left links before right links only after change", () => {
  const typeMaker = new RecordingTypeMaker();
  const events: string[] = [];
  const variable = new InspectableObjectLocalVariable(
    typeMaker,
    0,
    1,
    new ObjectType("pkg/Value", "pkg.Value", "Value"),
    "source",
  );
  variable.linkLeft(new RecordingLocalVariable("left1", events));
  variable.linkLeft(new RecordingLocalVariable("left2", events));
  variable.linkRight(new RecordingLocalVariable("right", events));

  variable.setType(
    typeBounds,
    new ObjectType("pkg/Value", "other.Value", "OtherValue"),
  );
  assert.deepEqual(events, []);

  variable.setType(typeBounds, ObjectType.TYPE_STRING);
  assert.strictEqual(variable.getType(), ObjectType.TYPE_STRING);
  assert.deepEqual(events, [
    "left1.right:source",
    "left2.right:source",
    "right.left:source",
  ]);
});

test("ObjectLocalVariable assignability preserves Object fast paths, object casts, and TypeMaker direction", () => {
  const typeMaker = new RecordingTypeMaker();
  const objectVariable = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    ObjectType.TYPE_OBJECT,
    "object",
  );

  assert.equal(
    objectVariable.isAssignableFrom(typeBounds, PrimitiveType.TYPE_INT),
    false,
  );
  assert.equal(
    objectVariable.isAssignableFrom(typeBounds, new ObjectType("I", 1)),
    true,
  );
  assert.equal(
    objectVariable.isAssignableFrom(typeBounds, new GenericType("T")),
    true,
  );

  const left = new ObjectType("pkg/Left", "pkg.Left", "Left");
  const right = new ObjectType("pkg/Right", "pkg.Right", "Right");
  const variable = new ObjectLocalVariable(typeMaker, 0, 1, left, "value");
  typeMaker.result = true;
  assert.equal(variable.isAssignableFrom(typeBounds, right), true);
  assert.deepEqual(typeMaker.calls, ["pkg/Left<-pkg/Right"]);

  const wrapper = new ObjectLocalVariable(typeMaker, 1, 1, right, "wrapper");
  assert.equal(variable.isAssignableFrom(typeBounds, wrapper), true);
  assert.deepEqual(typeMaker.calls, [
    "pkg/Left<-pkg/Right",
    "pkg/Left<-pkg/Right",
  ]);

  const genericVariable = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    new GenericType("T"),
    "generic",
  );
  assert.equal(genericVariable.isAssignableFrom(typeBounds, right), false);

  const objectLike = new ObjectLikeGenericType("X");
  const invalidCurrent = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    objectLike,
    "invalid",
  );
  assert.equal(
    captureName(() => invalidCurrent.isAssignableFrom(typeBounds, right)),
    "ClassCastException",
  );
  assert.equal(
    captureName(() => variable.isAssignableFrom(typeBounds, objectLike)),
    "ClassCastException",
  );
});

test("ObjectLocalVariable typeOnRight preserves sentinel identity, dimensions, enrichment, and generic replacement", () => {
  const typeMaker = new RecordingTypeMaker();
  const events: string[] = [];
  const undefinedVariable = new InspectableObjectLocalVariable(
    typeMaker,
    0,
    1,
    ObjectType.TYPE_UNDEFINED_OBJECT,
    "undefined",
  );
  undefinedVariable.linkLeft(new RecordingLocalVariable("observer", events));
  undefinedVariable.typeOnRight(typeBounds, ObjectType.TYPE_UNDEFINED_OBJECT);
  assert.strictEqual(undefinedVariable.getType(), ObjectType.TYPE_UNDEFINED_OBJECT);
  assert.deepEqual(events, []);

  undefinedVariable.typeOnRight(typeBounds, ObjectType.TYPE_STRING);
  assert.strictEqual(undefinedVariable.getType(), ObjectType.TYPE_STRING);
  assert.deepEqual(events, ["observer.right:undefined"]);

  const arrayVariable = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    new ObjectType("pkg/Array", "pkg.Array", "Array", 1),
    "array",
  );
  arrayVariable.typeOnRight(
    typeBounds,
    new ThrowingDimensionObjectType("pkg/Other", "pkg.Other", "Other"),
  );
  assert.deepEqual(typeMaker.calls, []);

  const rawBox = new ObjectType("pkg/Box", "pkg.Box", "Box");
  const parameterizedBox = parameterized("pkg/Box", "Box");
  const same = new ObjectLocalVariable(typeMaker, 0, 1, rawBox, "same");
  same.typeOnRight(typeBounds, parameterizedBox);
  assert.strictEqual(same.getType(), parameterizedBox);

  const alreadyParameterized = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    parameterizedBox,
    "parameterized",
  );
  const otherParameterizedBox = new ObjectType(
    "pkg/Box",
    "pkg.Box",
    "Box",
    ObjectType.TYPE_INTEGER,
  );
  alreadyParameterized.typeOnRight(typeBounds, otherParameterizedBox);
  assert.strictEqual(alreadyParameterized.getType(), parameterizedBox);

  const rawParent = new ObjectType("pkg/Parent", "pkg.Parent", "Parent");
  const parameterizedChild = parameterized("pkg/Child", "Child");
  const assignable = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    rawParent,
    "assignable",
  );
  typeMaker.result = true;
  assignable.typeOnRight(typeBounds, parameterizedChild);
  const enriched = assignable.getType();
  assert.ok(enriched instanceof ObjectType);
  assert.notStrictEqual(enriched, rawParent);
  assert.equal(enriched.getInternalName(), "pkg/Parent");
  assert.strictEqual(enriched.getTypeArguments(), ObjectType.TYPE_STRING);
  assert.deepEqual(typeMaker.calls, ["pkg/Parent<-pkg/Child"]);

  const genericIncoming = new GenericType("T");
  const generic = new InspectableObjectLocalVariable(
    typeMaker,
    0,
    1,
    new GenericType("T"),
    "generic",
  );
  const genericEvents: string[] = [];
  generic.linkLeft(new RecordingLocalVariable("genericObserver", genericEvents));
  generic.typeOnRight(typeBounds, genericIncoming);
  assert.strictEqual(generic.getType(), genericIncoming);
  assert.deepEqual(genericEvents, ["genericObserver.right:generic"]);
});

test("ObjectLocalVariable typeOnLeft ignores Object by equality and reverses TypeMaker direction", () => {
  const typeMaker = new RecordingTypeMaker();
  const rawParent = new ObjectType("pkg/Parent", "pkg.Parent", "Parent");
  const parameterizedChild = parameterized("pkg/Child", "Child");
  const variable = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    rawParent,
    "value",
  );

  variable.typeOnLeft(typeBounds, ObjectType.TYPE_UNDEFINED_OBJECT);
  variable.typeOnLeft(
    typeBounds,
    new ObjectType("java/lang/Object", "ignored.Object", "Ignored"),
  );
  assert.strictEqual(variable.getType(), rawParent);
  assert.deepEqual(typeMaker.calls, []);

  typeMaker.result = true;
  variable.typeOnLeft(typeBounds, parameterizedChild);
  const enriched = variable.getType();
  assert.ok(enriched instanceof ObjectType);
  assert.equal(enriched.getInternalName(), "pkg/Parent");
  assert.strictEqual(enriched.getTypeArguments(), ObjectType.TYPE_STRING);
  assert.deepEqual(typeMaker.calls, ["pkg/Child<-pkg/Parent"]);

  const undefinedVariable = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    ObjectType.TYPE_UNDEFINED_OBJECT,
    "undefined",
  );
  undefinedVariable.typeOnLeft(typeBounds, parameterizedChild);
  assert.strictEqual(undefinedVariable.getType(), parameterizedChild);

  const same = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    rawParent,
    "same",
  );
  const parameterizedParent = parameterized("pkg/Parent", "Parent");
  same.typeOnLeft(typeBounds, parameterizedParent);
  assert.strictEqual(same.getType(), parameterizedParent);
});

test("ObjectLocalVariable variable relations link reciprocally before propagation and retain links on cast failure", () => {
  const typeMaker = new RecordingTypeMaker();
  const target = new InspectableObjectLocalVariable(
    typeMaker,
    0,
    1,
    new ObjectType("pkg/Target", "pkg.Target", "Target"),
    "target",
  );
  const right = new InspectableObjectLocalVariable(
    typeMaker,
    1,
    1,
    parameterized("pkg/Target", "Target"),
    "right",
  );

  target.variableOnRight(typeBounds, right);
  assert.strictEqual(target.getType(), right.getType());
  assert.equal(target.hasRight(right), true);
  assert.equal(right.hasLeft(target), true);

  const leftTarget = new InspectableObjectLocalVariable(
    typeMaker,
    2,
    1,
    new ObjectType("pkg/Target", "pkg.Target", "Target"),
    "leftTarget",
  );
  const left = new InspectableObjectLocalVariable(
    typeMaker,
    3,
    1,
    parameterized("pkg/Target", "Target"),
    "left",
  );
  leftTarget.variableOnLeft(typeBounds, left);
  assert.equal(leftTarget.hasLeft(left), true);
  assert.equal(left.hasRight(leftTarget), true);

  const invalid = new InspectableObjectLocalVariable(
    typeMaker,
    4,
    1,
    new ObjectLikeGenericType("X"),
    "invalid",
  );
  assert.equal(
    captureName(() => target.variableOnRight(typeBounds, invalid)),
    "ClassCastException",
  );
  assert.equal(target.hasRight(invalid), true);
  assert.equal(invalid.hasLeft(target), true);
});

test("ObjectLocalVariable preserves Java null and internal-name failure timing", () => {
  const typeMaker = new RecordingTypeMaker();
  const nullType = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    null as unknown as Type,
    "null",
  );
  assert.equal(captureName(() => nullType.getDimension()), "NullPointerException");
  assert.equal(captureName(() => nullType.toString()), "NullPointerException");

  const nullTypeMaker = new ObjectLocalVariable(
    null as unknown as TypeMaker,
    0,
    1,
    new ObjectType("pkg/Left", "pkg.Left", "Left"),
    "maker",
  );
  assert.equal(
    captureName(() =>
      nullTypeMaker.isAssignableFrom(
        typeBounds,
        new ObjectType("pkg/Right", "pkg.Right", "Right"),
      ),
    ),
    "NullPointerException",
  );

  const nullInternal = new ObjectLocalVariable(
    typeMaker,
    0,
    1,
    new NullInternalNameObjectType("pkg/Left", "pkg.Left", "Left"),
    "internal",
  );
  assert.equal(
    captureName(() =>
      nullInternal.typeOnRight(
        typeBounds,
        new ObjectType("pkg/Right", "pkg.Right", "Right"),
      ),
    ),
    "NullPointerException",
  );
});
