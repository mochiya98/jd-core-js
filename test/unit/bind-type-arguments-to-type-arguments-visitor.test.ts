import assert from "node:assert/strict";
import test from "node:test";

import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";
import { BindTypeArgumentsToTypeArgumentsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/BindTypeArgumentsToTypeArgumentsVisitor.ts";

function argumentsOf(...values: TypeArgument[]): TypeArguments {
  const result = new TypeArguments(values.length);
  for (const value of values) {
    result.add(value);
  }
  return result;
}

function bind(
  visitor: BindTypeArgumentsToTypeArgumentsVisitor,
  bindings: Map<string | null, TypeArgument | null>,
  value: BaseTypeArgument,
): BaseTypeArgument | null {
  visitor.setBindings(bindings);
  visitor.init();
  value.acceptTypeArgumentVisitor(visitor);
  return visitor.getTypeArgument();
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("BindTypeArgumentsToTypeArgumentsVisitor retains bindings and applies dimensions", () => {
  const visitor = new BindTypeArgumentsToTypeArgumentsVisitor();
  const bindings = new Map<string | null, TypeArgument | null>();

  visitor.setBindings(bindings);
  bindings.set("T", ObjectType.TYPE_INTEGER);
  visitor.init();
  new GenericType("T", 3).acceptTypeArgumentVisitor(visitor);

  const result = visitor.getTypeArgument();
  assert.ok(result instanceof ObjectType);
  assert.equal(result.getInternalName(), "java/lang/Integer");
  assert.equal(result.getDimension(), 3);

  bindings.set("T", WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT);
  assert.equal(
    bind(visitor, bindings, new GenericType("T", 2)),
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  );

  bindings.delete("T");
  assert.equal(bind(visitor, bindings, new GenericType("T")), null);
  bindings.set("T", null);
  assert.equal(bind(visitor, bindings, new GenericType("T")), null);
});

test("BindTypeArgumentsToTypeArgumentsVisitor suppresses Object results by Java equality", () => {
  const visitor = new BindTypeArgumentsToTypeArgumentsVisitor();
  const equalObject = new ObjectType(
    "java/lang/Object",
    "java.lang.Object",
    "Object",
  );

  assert.equal(
    bind(visitor, new Map([["T", equalObject]]), new GenericType("T")),
    null,
  );
  assert.equal(bind(visitor, new Map(), ObjectType.TYPE_OBJECT), null);
});

test("BindTypeArgumentsToTypeArgumentsVisitor preserves scalar identities", () => {
  const visitor = new BindTypeArgumentsToTypeArgumentsVisitor();
  const values: TypeArgument[] = [
    PrimitiveType.TYPE_INT,
    ObjectType.TYPE_STRING,
    DiamondTypeArgument.DIAMOND,
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  ];

  for (const value of values) {
    assert.equal(bind(visitor, new Map(), value), value);
  }
});

test("BindTypeArgumentsToTypeArgumentsVisitor normalizes bounded wildcards", () => {
  const visitor = new BindTypeArgumentsToTypeArgumentsVisitor();
  const generic = new GenericType("T");
  const unchangedExtends = new WildcardExtendsTypeArgument(generic);
  const unchangedSuper = new WildcardSuperTypeArgument(generic);

  assert.equal(
    bind(visitor, new Map([["T", generic]]), unchangedExtends),
    unchangedExtends,
  );
  assert.equal(
    bind(visitor, new Map([["T", generic]]), unchangedSuper),
    unchangedSuper,
  );

  assert.equal(
    bind(
      visitor,
      new Map([["T", ObjectType.TYPE_OBJECT]]),
      new WildcardExtendsTypeArgument(new GenericType("T")),
    ),
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  );
  assert.equal(
    bind(
      visitor,
      new Map([["T", WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT]]),
      new WildcardExtendsTypeArgument(new GenericType("T")),
    ),
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  );

  const extendsInteger = bind(
    visitor,
    new Map([["T", ObjectType.TYPE_INTEGER]]),
    new WildcardExtendsTypeArgument(new GenericType("T")),
  );
  assert.ok(extendsInteger instanceof WildcardExtendsTypeArgument);
  assert.equal(extendsInteger.getType(), ObjectType.TYPE_INTEGER);

  const superObject = bind(
    visitor,
    new Map([["T", ObjectType.TYPE_OBJECT]]),
    new WildcardSuperTypeArgument(new GenericType("T")),
  );
  assert.ok(superObject instanceof WildcardSuperTypeArgument);
  assert.equal(superObject.getType(), ObjectType.TYPE_OBJECT);
});

test("BindTypeArgumentsToTypeArgumentsVisitor reuses and rebuilds object types", () => {
  const visitor = new BindTypeArgumentsToTypeArgumentsVisitor();
  const generic = new GenericType("T");
  const unchangedArguments = argumentsOf(generic);
  const unchanged = new ObjectType(
    "example/Box",
    "example.Box",
    "Box",
    unchangedArguments,
    2,
  );

  assert.equal(bind(visitor, new Map([["T", generic]]), unchanged), unchanged);

  const changed = bind(
    visitor,
    new Map([["T", ObjectType.TYPE_STRING]]),
    unchanged,
  );
  assert.ok(changed instanceof ObjectType);
  assert.notEqual(changed, unchanged);
  assert.equal(changed.getInternalName(), "example/Box");
  assert.equal(changed.getDimension(), 2);
  const changedArguments = changed.getTypeArguments();
  assert.ok(changedArguments instanceof TypeArguments);
  assert.equal(changedArguments.get(0), ObjectType.TYPE_STRING);

  assert.equal(bind(visitor, new Map(), unchanged), null);
});

test("BindTypeArgumentsToTypeArgumentsVisitor rebuilds inner types after outer or argument changes", () => {
  const visitor = new BindTypeArgumentsToTypeArgumentsVisitor();
  const outerArguments = argumentsOf(new GenericType("T"));
  const innerArguments = argumentsOf(new GenericType("U"));
  const outer = new ObjectType(
    "example/Outer",
    "example.Outer",
    "Outer",
    outerArguments,
  );
  const inner = new InnerObjectType(
    "example/Outer$Inner",
    "example.Outer.Inner",
    "Inner",
    innerArguments,
    1,
    outer,
  );

  const unchanged = bind(
    visitor,
    new Map([
      ["T", outerArguments.get(0)],
      ["U", innerArguments.get(0)],
    ]),
    inner,
  );
  assert.equal(unchanged, inner);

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
  const changedOuterArguments = changed.getOuterType().getTypeArguments();
  assert.ok(changedOuterArguments instanceof TypeArguments);
  assert.equal(changedOuterArguments.get(0), ObjectType.TYPE_STRING);
  const changedInnerArguments = changed.getTypeArguments();
  assert.ok(changedInnerArguments instanceof TypeArguments);
  assert.equal(changedInnerArguments.get(0), ObjectType.TYPE_INTEGER);
  assert.equal(changed.getDimension(), 1);

  const missingOuter = bind(visitor, new Map([["U", ObjectType.TYPE_INTEGER]]), inner);
  assert.ok(missingOuter instanceof InnerObjectType);
  assert.equal(missingOuter.getOuterType(), null);
});

test("BindTypeArgumentsToTypeArgumentsVisitor copies lists only after the first change", () => {
  const visitor = new BindTypeArgumentsToTypeArgumentsVisitor();
  const unchanged = argumentsOf(PrimitiveType.TYPE_INT, ObjectType.TYPE_STRING);
  assert.equal(bind(visitor, new Map(), unchanged), unchanged);

  const source = argumentsOf(
    PrimitiveType.TYPE_INT,
    new GenericType("T"),
    ObjectType.TYPE_STRING,
  );
  const changed = bind(visitor, new Map([["T", ObjectType.TYPE_INTEGER]]), source);
  assert.ok(changed instanceof TypeArguments);
  assert.notEqual(changed, source);
  assert.equal(changed.get(0), PrimitiveType.TYPE_INT);
  assert.equal(changed.get(1), ObjectType.TYPE_INTEGER);
  assert.equal(changed.get(2), ObjectType.TYPE_STRING);

  const shortCircuit = argumentsOf(
    new GenericType("T"),
    new GenericType("Missing"),
  );
  shortCircuit.add(null as unknown as TypeArgument);
  assert.equal(
    bind(visitor, new Map([["T", ObjectType.TYPE_INTEGER]]), shortCircuit),
    null,
  );

  assert.equal(bind(visitor, new Map(), new TypeArguments()), null);
});

test("BindTypeArgumentsToTypeArgumentsVisitor preserves Java raw-map cast timing", () => {
  const visitor = new BindTypeArgumentsToTypeArgumentsVisitor();
  const rawList = argumentsOf(ObjectType.TYPE_STRING);
  const rawBindings = new Map<string | null, TypeArgument | null>([
    ["T", rawList as unknown as TypeArgument],
  ]);

  visitor.setBindings(rawBindings);
  visitor.init();
  assertJavaError(
    () => new GenericType("T").acceptTypeArgumentVisitor(visitor),
    "ClassCastException",
  );
  assert.equal(visitor.getTypeArgument(), null);

  rawBindings.set("T", "text" as unknown as TypeArgument);
  visitor.init();
  assertJavaError(
    () => new GenericType("T").acceptTypeArgumentVisitor(visitor),
    "ClassCastException",
  );
  assert.equal(visitor.getTypeArgument(), null);
});

test("BindTypeArgumentsToTypeArgumentsVisitor preserves Java null failures", () => {
  const visitor = new BindTypeArgumentsToTypeArgumentsVisitor();

  visitor.init();
  assertJavaError(
    () => new GenericType("T").acceptTypeArgumentVisitor(visitor),
    "NullPointerException",
  );

  visitor.setBindings(new Map());
  assertJavaError(
    () => visitor.visitObjectType(null as unknown as ObjectType),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitInnerObjectType(null as unknown as InnerObjectType),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitTypeArguments(null as unknown as TypeArguments),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      visitor.visitWildcardExtendsTypeArgument(
        null as unknown as WildcardExtendsTypeArgument,
      ),
    "NullPointerException",
  );

  const nullElement = new TypeArguments();
  nullElement.add(null as unknown as TypeArgument);
  visitor.init();
  assertJavaError(
    () => nullElement.acceptTypeArgumentVisitor(visitor),
    "NullPointerException",
  );
  assert.equal(visitor.getTypeArgument(), null);
});
