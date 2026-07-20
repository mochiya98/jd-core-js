import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";
import { BindTypesToTypesVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/BindTypesToTypesVisitor.ts";

function argumentsOf(...values: TypeArgument[]): TypeArguments {
  const result = new TypeArguments(values.length);
  for (const value of values) {
    result.add(value);
  }
  return result;
}

function bind(
  visitor: BindTypesToTypesVisitor,
  bindings: Map<string | null, TypeArgument | null>,
  value: BaseType,
): BaseType | null {
  visitor.setBindings(bindings);
  visitor.init();
  value.acceptTypeVisitor(visitor);
  return visitor.getType();
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("BindTypesToTypesVisitor translates the upstream generic binding assertions", () => {
  const bindings = new Map<string | null, TypeArgument | null>([
    ["I", ObjectType.TYPE_INTEGER],
  ]);
  const visitor = new BindTypesToTypesVisitor();

  assert.equal(visitor.getType(), null);
  assert.equal(bind(visitor, bindings, new GenericType("I", 0)), ObjectType.TYPE_INTEGER);

  const dimensioned = bind(visitor, bindings, new GenericType("I", 3));
  assert.ok(dimensioned instanceof ObjectType);
  assert.ok(dimensioned.equals(ObjectType.TYPE_INTEGER.createType(3)));
  assert.equal(dimensioned.getDimension(), 3);

  visitor.init();
  assert.equal(visitor.getType(), null);
});

test("BindTypesToTypesVisitor retains bindings and propagates them to the child visitor", () => {
  const visitor = new BindTypesToTypesVisitor();
  const bindings = new Map<string | null, TypeArgument | null>();
  const sourceArguments = argumentsOf(new GenericType("T"));
  const source = new ObjectType(
    "example/Box",
    "example.Box",
    "Box",
    sourceArguments,
  );

  visitor.setBindings(bindings);
  bindings.set("T", ObjectType.TYPE_STRING);
  visitor.init();
  source.acceptTypeVisitor(visitor);

  const result = visitor.getType();
  assert.ok(result instanceof ObjectType);
  assert.notEqual(result, source);
  const resultArguments = result.getTypeArguments();
  assert.ok(resultArguments instanceof TypeArguments);
  assert.equal(resultArguments.get(0), ObjectType.TYPE_STRING);
});

test("BindTypesToTypesVisitor preserves primitive and object identities when unchanged", () => {
  const visitor = new BindTypesToTypesVisitor();
  const generic = new GenericType("T");
  const sourceArguments = argumentsOf(generic);
  const parameterized = new ObjectType(
    "example/Box",
    "example.Box",
    "Box",
    sourceArguments,
    2,
  );

  assert.equal(bind(visitor, new Map(), PrimitiveType.TYPE_INT), PrimitiveType.TYPE_INT);
  assert.equal(bind(visitor, new Map(), ObjectType.TYPE_STRING), ObjectType.TYPE_STRING);
  assert.equal(bind(visitor, new Map([["T", generic]]), parameterized), parameterized);

  const raw = bind(visitor, new Map(), parameterized);
  assert.ok(raw instanceof ObjectType);
  assert.notEqual(raw, parameterized);
  assert.equal(raw.getTypeArguments(), null);
  assert.equal(raw.getDimension(), 2);
});

test("BindTypesToTypesVisitor preserves generic fallback and accumulated dimensions", () => {
  const visitor = new BindTypesToTypesVisitor();

  assert.equal(bind(visitor, new Map(), new GenericType("T")), ObjectType.TYPE_OBJECT);

  const missingArray = bind(visitor, new Map(), new GenericType("T", 3));
  assert.ok(missingArray instanceof ObjectType);
  assert.equal(missingArray.getInternalName(), "java/lang/Object");
  assert.equal(missingArray.getDimension(), 3);

  const wildcardArray = bind(
    visitor,
    new Map([["T", WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT]]),
    new GenericType("T", 2),
  );
  assert.ok(wildcardArray instanceof ObjectType);
  assert.equal(wildcardArray.getInternalName(), "java/lang/Object");
  assert.equal(wildcardArray.getDimension(), 2);

  const boundedArray = bind(
    visitor,
    new Map([
      [
        "T",
        new WildcardExtendsTypeArgument(
          ObjectType.TYPE_STRING.createType(1) as Type,
        ),
      ],
    ]),
    new GenericType("T", 2),
  );
  assert.ok(boundedArray instanceof ObjectType);
  assert.equal(boundedArray.getInternalName(), "java/lang/String");
  assert.equal(boundedArray.getDimension(), 3);
});

test("BindTypesToTypesVisitor reuses and rebuilds inner object types in source order", () => {
  const visitor = new BindTypesToTypesVisitor();
  const outerGeneric = new GenericType("T");
  const innerGeneric = new GenericType("U");
  const outer = new ObjectType(
    "example/Outer",
    "example.Outer",
    "Outer",
    argumentsOf(outerGeneric),
  );
  const inner = new InnerObjectType(
    "example/Outer$Inner",
    "example.Outer.Inner",
    "Inner",
    argumentsOf(innerGeneric),
    1,
    outer,
  );

  assert.equal(
    bind(
      visitor,
      new Map([
        ["T", outerGeneric],
        ["U", innerGeneric],
      ]),
      inner,
    ),
    inner,
  );

  const changed = bind(
    visitor,
    new Map([
      ["T", ObjectType.TYPE_STRING],
      ["U", ObjectType.TYPE_INTEGER],
    ]),
    inner,
  );
  assert.ok(changed instanceof InnerObjectType);
  assert.notEqual(changed, inner);
  assert.notEqual(changed.getOuterType(), outer);
  assert.equal(changed.getDimension(), 1);
  const changedOuterArguments = changed.getOuterType().getTypeArguments();
  assert.ok(changedOuterArguments instanceof TypeArguments);
  assert.equal(changedOuterArguments.get(0), ObjectType.TYPE_STRING);
  const changedInnerArguments = changed.getTypeArguments();
  assert.ok(changedInnerArguments instanceof TypeArguments);
  assert.equal(changedInnerArguments.get(0), ObjectType.TYPE_INTEGER);

  const wildcardInner = new InnerObjectType(
    "example/Outer$Wildcard",
    "example.Outer.Wildcard",
    "Wildcard",
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
    outer,
  );
  const wildcardChangedOuter = bind(
    visitor,
    new Map([["T", ObjectType.TYPE_STRING]]),
    wildcardInner,
  );
  assert.ok(wildcardChangedOuter instanceof InnerObjectType);
  assert.equal(wildcardChangedOuter.getTypeArguments(), null);
});

test("BindTypesToTypesVisitor copies Types only after the first changed element", () => {
  const visitor = new BindTypesToTypesVisitor();
  const unchanged = new Types(PrimitiveType.TYPE_INT, ObjectType.TYPE_STRING);
  const empty = new Types();

  assert.equal(bind(visitor, new Map(), empty), empty);
  assert.equal(bind(visitor, new Map(), unchanged), unchanged);

  const source = new Types(
    PrimitiveType.TYPE_INT,
    new GenericType("T"),
    ObjectType.TYPE_STRING,
    new GenericType("Missing", 1),
  );
  const changed = bind(
    visitor,
    new Map([["T", ObjectType.TYPE_INTEGER]]),
    source,
  );

  assert.ok(changed instanceof Types);
  assert.notEqual(changed, source);
  assert.equal(changed.size(), 4);
  assert.equal(changed.get(0), PrimitiveType.TYPE_INT);
  assert.equal(changed.get(1), ObjectType.TYPE_INTEGER);
  assert.equal(changed.get(2), ObjectType.TYPE_STRING);
  assert.ok(changed.get(3) instanceof ObjectType);
  assert.equal(changed.get(3).getInternalName(), "java/lang/Object");
  assert.equal(changed.get(3).getDimension(), 1);
});

test("BindTypesToTypesVisitor preserves Java null and raw-generic cast timing", () => {
  const visitor = new BindTypesToTypesVisitor();

  visitor.visitPrimitiveType(null as unknown as PrimitiveType);
  assert.equal(visitor.getType(), null);

  assertJavaError(
    () => new GenericType("T").acceptTypeVisitor(visitor),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitObjectType(null as unknown as ObjectType),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitInnerObjectType(null as unknown as InnerObjectType),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitTypes(null as unknown as Types),
    "NullPointerException",
  );

  const rawBindings = new Map<string | null, TypeArgument | null>([
    ["T", new TypeArguments(ObjectType.TYPE_STRING) as unknown as TypeArgument],
  ]);
  assertJavaError(
    () => bind(visitor, rawBindings, new GenericType("T")),
    "ClassCastException",
  );

  rawBindings.set("T", "text" as unknown as TypeArgument);
  assertJavaError(
    () => bind(visitor, rawBindings, new GenericType("T")),
    "ClassCastException",
  );

  const nullElement = new Types([null as unknown as Type]);
  assertJavaError(
    () => bind(visitor, new Map(), nullElement),
    "NullPointerException",
  );

  const nestedTypes = new Types([new Types() as unknown as Type]);
  assertJavaError(
    () => bind(visitor, new Map(), nestedTypes),
    "ClassCastException",
  );
});
