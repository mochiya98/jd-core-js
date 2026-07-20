import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { PopulateBindingsWithTypeArgumentVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/PopulateBindingsWithTypeArgumentVisitor.ts";

const EMPTY_LOADER: Loader = {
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

class ExposedVisitor extends PopulateBindingsWithTypeArgumentVisitor {
  public getCurrent(): BaseTypeArgument | null {
    return this.current;
  }
}

class CountingObjectType extends ObjectType {
  public typeArgumentReads = 0;

  public override getTypeArguments(): BaseTypeArgument | null {
    this.typeArgumentReads += 1;
    return super.getTypeArguments();
  }
}

class CountingInnerObjectType extends InnerObjectType {
  public typeArgumentReads = 0;

  public override getTypeArguments(): BaseTypeArgument | null {
    this.typeArgumentReads += 1;
    return super.getTypeArguments();
  }
}

class RecordingTypeMaker extends TypeMaker {
  public readonly calls: Array<{
    readonly bounds: Map<string, BaseType>;
    readonly left: ObjectType;
    readonly right: ObjectType;
  }> = [];

  private readonly results: boolean[];

  public constructor(...results: boolean[]) {
    super(EMPTY_LOADER);
    this.results = [...results];
  }

  public override isAssignable(
    typeBounds: Map<string, BaseType>,
    left: ObjectType,
    right: ObjectType,
  ): boolean {
    this.calls.push({ bounds: typeBounds, left, right });
    return this.results.shift() ?? false;
  }
}

function maps(): {
  contextual: Map<string | null, BaseType | null>;
  bindings: Map<string | null, TypeArgument | null>;
  bounds: Map<string | null, BaseType | null>;
} {
  return {
    contextual: new Map(),
    bindings: new Map(),
    bounds: new Map(),
  };
}

test("PopulateBindingsWithTypeArgumentVisitor translates the upstream static-method binding case", () => {
  const wildcardExtendsString = new WildcardExtendsTypeArgument(
    ObjectType.TYPE_STRING,
  );
  const returnedType: BaseTypeArgument = new ObjectType(
    "java/util/List",
    "java.util.List",
    "List",
    wildcardExtendsString,
  );
  const parameterTypes: BaseTypeArgument = new TypeArguments([
    new ObjectType(
      "java/util/Set",
      "java.util.Set",
      "Set",
      ObjectType.TYPE_INTEGER,
    ),
    PrimitiveType.TYPE_INT,
  ]);

  const genericReturnedType: BaseTypeArgument = new ObjectType(
    "java/util/List",
    "java.util.List",
    "List",
    new GenericType("O"),
  );
  const genericParameterTypes: BaseTypeArgument = new TypeArguments([
    new ObjectType(
      "java/util/Set",
      "java.util.Set",
      "Set",
      new GenericType("I"),
    ),
    PrimitiveType.TYPE_INT,
  ]);

  const visitor = new PopulateBindingsWithTypeArgumentVisitor(
    new TypeMaker(EMPTY_LOADER),
  );
  const bindings = new Map<string | null, TypeArgument | null>([
    ["I", null],
    ["O", null],
  ]);
  const typeBounds = new Map<string | null, BaseType | null>();

  visitor.init(typeBounds, bindings, typeBounds, returnedType);
  genericReturnedType.acceptTypeArgumentVisitor(visitor);

  visitor.init(typeBounds, bindings, typeBounds, parameterTypes);
  genericParameterTypes.acceptTypeArgumentVisitor(visitor);

  assert.equal(bindings.get("I"), ObjectType.TYPE_INTEGER);
  assert.equal(bindings.get("O"), wildcardExtendsString);
});

test("TypeArguments traversal truncates at the shorter list and retains the last current element", () => {
  const visitor = new ExposedVisitor(new TypeMaker(EMPTY_LOADER));
  const state = maps();
  state.bindings.set("A", null);
  state.bindings.set("B", null);
  state.bindings.set("C", null);

  const actual = new TypeArguments([
    ObjectType.TYPE_STRING,
    ObjectType.TYPE_INTEGER,
  ]);
  const generic = new TypeArguments([
    new GenericType("A"),
    new GenericType("B"),
    new GenericType("C"),
  ]);

  visitor.init(state.contextual, state.bindings, state.bounds, actual);
  generic.acceptTypeArgumentVisitor(visitor);

  assert.equal(state.bindings.get("A"), ObjectType.TYPE_STRING);
  assert.equal(state.bindings.get("B"), ObjectType.TYPE_INTEGER);
  assert.equal(state.bindings.get("C"), null);
  assert.equal(visitor.getCurrent(), ObjectType.TYPE_INTEGER);
});

test("Generic binding honors contextual bounds and preserves signed dimension subtraction", () => {
  const visitor = new PopulateBindingsWithTypeArgumentVisitor(
    new TypeMaker(EMPTY_LOADER),
  );
  const incompatible = maps();
  incompatible.bindings.set("T", null);
  incompatible.contextual.set("T", ObjectType.TYPE_STRING);
  incompatible.bounds.set("U", ObjectType.TYPE_INTEGER);

  visitor.init(
    incompatible.contextual,
    incompatible.bindings,
    incompatible.bounds,
    new GenericType("U", 3),
  );
  new GenericType("T", 1).acceptTypeArgumentVisitor(visitor);
  assert.equal(incompatible.bindings.get("T"), null);

  const compatible = maps();
  compatible.bindings.set("T", null);
  compatible.contextual.set("T", ObjectType.TYPE_STRING);
  compatible.bounds.set("U", ObjectType.TYPE_STRING);
  visitor.init(
    compatible.contextual,
    compatible.bindings,
    compatible.bounds,
    new GenericType("U", 3),
  );
  new GenericType("T", 1).acceptTypeArgumentVisitor(visitor);

  const result = compatible.bindings.get("T");
  assert.ok(result instanceof GenericType);
  assert.equal(result.getName(), "U");
  assert.equal(result.getDimension(), 2);

  const missingCurrentBound = maps();
  missingCurrentBound.bindings.set("T", null);
  missingCurrentBound.contextual.set("T", ObjectType.TYPE_STRING);
  visitor.init(
    missingCurrentBound.contextual,
    missingCurrentBound.bindings,
    missingCurrentBound.bounds,
    new GenericType("V"),
  );
  new GenericType("T").acceptTypeArgumentVisitor(visitor);
  assert.ok(missingCurrentBound.bindings.get("T") instanceof GenericType);
});

test("Repeated object bindings use directional assignability and wildcard fallback", () => {
  const existing = new ObjectType("example/A", "example.A", "A");
  const current = new ObjectType("example/B", "example.B", "B");

  const replacingMaker = new RecordingTypeMaker(false, true);
  const replacingVisitor = new PopulateBindingsWithTypeArgumentVisitor(
    replacingMaker,
  );
  const replacing = maps();
  replacing.bindings.set("T", existing);
  replacingVisitor.init(
    replacing.contextual,
    replacing.bindings,
    replacing.bounds,
    current,
  );
  new GenericType("T").acceptTypeArgumentVisitor(replacingVisitor);

  assert.equal(replacing.bindings.get("T"), current);
  assert.equal(replacingMaker.calls.length, 2);
  assert.deepEqual(
    replacingMaker.calls.map(({ left, right }) => [
      left.getInternalName(),
      right.getInternalName(),
    ]),
    [
      ["example/A", "example/B"],
      ["example/B", "example/A"],
    ],
  );
  assert.equal(
    replacingMaker.calls[0]?.bounds,
    replacing.bounds as unknown as Map<string, BaseType>,
  );

  const wildcardMaker = new RecordingTypeMaker(false, false);
  const wildcardVisitor = new PopulateBindingsWithTypeArgumentVisitor(
    wildcardMaker,
  );
  const wildcard = maps();
  wildcard.bindings.set("T", existing);
  wildcardVisitor.init(
    wildcard.contextual,
    wildcard.bindings,
    wildcard.bounds,
    current,
  );
  new GenericType("T").acceptTypeArgumentVisitor(wildcardVisitor);
  assert.equal(
    wildcard.bindings.get("T"),
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  );

  const retainedMaker = new RecordingTypeMaker(true);
  const retainedVisitor = new PopulateBindingsWithTypeArgumentVisitor(
    retainedMaker,
  );
  const retained = maps();
  retained.bindings.set("T", existing);
  retainedVisitor.init(
    retained.contextual,
    retained.bindings,
    retained.bounds,
    current,
  );
  new GenericType("T").acceptTypeArgumentVisitor(retainedVisitor);
  assert.equal(retained.bindings.get("T"), existing);
  assert.equal(retainedMaker.calls.length, 1);
});

test("First bindings rewrite raw Class and preserve wildcard/object/inner traversal gates", () => {
  const visitor = new PopulateBindingsWithTypeArgumentVisitor(
    new TypeMaker(EMPTY_LOADER),
  );

  const classState = maps();
  classState.bindings.set("T", null);
  const classArray = ObjectType.TYPE_CLASS.createType(3) as ObjectType;
  visitor.init(
    classState.contextual,
    classState.bindings,
    classState.bounds,
    classArray,
  );
  new GenericType("T", 1).acceptTypeArgumentVisitor(visitor);
  const classBinding = classState.bindings.get("T");
  assert.ok(classBinding instanceof ObjectType);
  assert.equal(classBinding.getInternalName(), "java/lang/Class");
  assert.equal(classBinding.getDimension(), 2);
  assert.equal(
    classBinding.getTypeArguments(),
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  );

  const wildcardState = maps();
  wildcardState.bindings.set("T", null);
  visitor.init(
    wildcardState.contextual,
    wildcardState.bindings,
    wildcardState.bounds,
    new WildcardExtendsTypeArgument(ObjectType.TYPE_STRING),
  );
  new WildcardExtendsTypeArgument(
    new GenericType("T"),
  ).acceptTypeArgumentVisitor(visitor);
  assert.equal(wildcardState.bindings.get("T"), ObjectType.TYPE_STRING);

  const superState = maps();
  superState.bindings.set("T", null);
  visitor.init(
    superState.contextual,
    superState.bindings,
    superState.bounds,
    new WildcardSuperTypeArgument(ObjectType.TYPE_INTEGER),
  );
  new WildcardSuperTypeArgument(
    new GenericType("T"),
  ).acceptTypeArgumentVisitor(visitor);
  assert.equal(superState.bindings.get("T"), ObjectType.TYPE_INTEGER);

  const objectState = maps();
  objectState.bindings.set("T", null);
  visitor.init(
    objectState.contextual,
    objectState.bindings,
    objectState.bounds,
    new ObjectType("example/Box", "example.Box", "Box", ObjectType.TYPE_STRING),
  );
  new ObjectType(
    "example/Box",
    "example.Box",
    "Box",
    new GenericType("T"),
  ).acceptTypeArgumentVisitor(visitor);
  assert.equal(objectState.bindings.get("T"), ObjectType.TYPE_STRING);

  const blockedObjectState = maps();
  blockedObjectState.bindings.set("T", null);
  visitor.init(
    blockedObjectState.contextual,
    blockedObjectState.bindings,
    blockedObjectState.bounds,
    new GenericType("U"),
  );
  new ObjectType(
    "example/Box",
    "example.Box",
    "Box",
    new GenericType("T"),
  ).acceptTypeArgumentVisitor(visitor);
  assert.equal(blockedObjectState.bindings.get("T"), null);

  const outer = new ObjectType("example/Outer", "example.Outer", "Outer");
  const innerState = maps();
  innerState.bindings.set("T", null);
  visitor.init(
    innerState.contextual,
    innerState.bindings,
    innerState.bounds,
    new InnerObjectType(
      "example/Outer$Inner",
      "example.Outer.Inner",
      "Inner",
      ObjectType.TYPE_INTEGER,
      outer,
    ),
  );
  new InnerObjectType(
    "example/Outer$Inner",
    "example.Outer.Inner",
    "Inner",
    new GenericType("T"),
    outer,
  ).acceptTypeArgumentVisitor(visitor);
  assert.equal(innerState.bindings.get("T"), ObjectType.TYPE_INTEGER);
});

test("Object and inner visits preserve Java getter call counts", () => {
  const visitor = new PopulateBindingsWithTypeArgumentVisitor(
    new TypeMaker(EMPTY_LOADER),
  );

  const objectState = maps();
  objectState.bindings.set("O", null);
  const countingObject = new CountingObjectType(
    "example/Box",
    "example.Box",
    "Box",
    new GenericType("O"),
  );
  visitor.init(
    objectState.contextual,
    objectState.bindings,
    objectState.bounds,
    new ObjectType(
      "example/Box",
      "example.Box",
      "Box",
      ObjectType.TYPE_STRING,
    ),
  );
  countingObject.acceptTypeArgumentVisitor(visitor);
  assert.equal(countingObject.typeArgumentReads, 2);
  assert.equal(objectState.bindings.get("O"), ObjectType.TYPE_STRING);

  const outer = new ObjectType("example/Outer", "example.Outer", "Outer");
  const innerState = maps();
  innerState.bindings.set("I", null);
  const countingInner = new CountingInnerObjectType(
    "example/Outer$Inner",
    "example.Outer.Inner",
    "Inner",
    new GenericType("I"),
    outer,
  );
  visitor.init(
    innerState.contextual,
    innerState.bindings,
    innerState.bounds,
    new InnerObjectType(
      "example/Outer$Inner",
      "example.Outer.Inner",
      "Inner",
      ObjectType.TYPE_INTEGER,
      outer,
    ),
  );
  countingInner.acceptTypeArgumentVisitor(visitor);
  assert.equal(countingInner.typeArgumentReads, 2);
  assert.equal(innerState.bindings.get("I"), ObjectType.TYPE_INTEGER);
});

test("Visitor methods preserve Java short-circuit and null failure timing", () => {
  const visitor = new PopulateBindingsWithTypeArgumentVisitor(
    new TypeMaker(EMPTY_LOADER),
  );

  visitor.visitTypeArguments(null as never);
  visitor.visitObjectType(null as never);
  visitor.visitInnerObjectType(null as never);
  visitor.visitWildcardExtendsTypeArgument(null as never);
  visitor.visitWildcardSuperTypeArgument(null as never);
  visitor.visitDiamondTypeArgument(null as never);
  visitor.visitWildcardTypeArgument(null as never);
  visitor.visitPrimitiveType(null as never);

  assertJavaError(
    () => visitor.visitGenericType(null as never),
    "NullPointerException",
  );

  const listState = maps();
  visitor.init(
    listState.contextual,
    listState.bindings,
    listState.bounds,
    new TypeArguments(),
  );
  assertJavaError(
    () => visitor.visitTypeArguments(null as never),
    "NullPointerException",
  );

  const objectState = maps();
  visitor.init(
    objectState.contextual,
    objectState.bindings,
    objectState.bounds,
    ObjectType.TYPE_STRING,
  );
  assertJavaError(
    () => visitor.visitObjectType(null as never),
    "NullPointerException",
  );

  const wildcardState = maps();
  const exposedVisitor = new ExposedVisitor(new TypeMaker(EMPTY_LOADER));
  exposedVisitor.init(
    wildcardState.contextual,
    wildcardState.bindings,
    wildcardState.bounds,
    new WildcardExtendsTypeArgument(ObjectType.TYPE_STRING),
  );
  assertJavaError(
    () => exposedVisitor.visitWildcardExtendsTypeArgument(null as never),
    "NullPointerException",
  );
  assert.equal(exposedVisitor.getCurrent(), ObjectType.TYPE_STRING);

  exposedVisitor.init(
    wildcardState.contextual,
    wildcardState.bindings,
    wildcardState.bounds,
    new WildcardSuperTypeArgument(ObjectType.TYPE_INTEGER),
  );
  assertJavaError(
    () => exposedVisitor.visitWildcardSuperTypeArgument(null as never),
    "NullPointerException",
  );
  assert.equal(exposedVisitor.getCurrent(), ObjectType.TYPE_INTEGER);

  const nullBindings = maps();
  visitor.init(
    nullBindings.contextual,
    null as unknown as Map<string | null, TypeArgument | null>,
    nullBindings.bounds,
    ObjectType.TYPE_STRING,
  );
  assertJavaError(
    () => new GenericType("T").acceptTypeArgumentVisitor(visitor),
    "NullPointerException",
  );

  const nullNameState = maps();
  nullNameState.bindings.set("T", null);
  visitor.init(
    nullNameState.contextual,
    nullNameState.bindings,
    nullNameState.bounds,
    new ObjectType(null as unknown as string, null, "Broken"),
  );
  assertJavaError(
    () => new GenericType("T").acceptTypeArgumentVisitor(visitor),
    "NullPointerException",
  );
});
