import assert from "node:assert/strict";
import test from "node:test";

import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";
import { GenerateParameterSuffixNameVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/GenerateParameterSuffixNameVisitor.ts";
import { PopulateBlackListNamesVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/PopulateBlackListNamesVisitor.ts";
import { SearchInTypeArgumentVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SearchInTypeArgumentVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("SearchInTypeArgumentVisitor recursively reports and resets wildcard and generic state", () => {
  const visitor = new SearchInTypeArgumentVisitor();

  assert.equal(visitor.containsWildcard(), false);
  assert.equal(visitor.containsWildcardSuperOrExtendsType(), false);
  assert.equal(visitor.containsGeneric(), false);

  const outerArguments = new TypeArguments([new GenericType("OuterT")]);
  const outer = new ObjectType(
    "example/Outer",
    "example.Outer",
    "Outer",
    outerArguments,
  );
  const innerArguments = new TypeArguments([
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  ]);
  const inner = new InnerObjectType(
    "example/Outer$Inner",
    "example.Outer.Inner",
    "Inner",
    innerArguments,
    outer,
  );

  inner.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.containsWildcard(), true);
  assert.equal(visitor.containsWildcardSuperOrExtendsType(), false);
  assert.equal(visitor.containsGeneric(), true);

  visitor.init();
  const boundedPayload = new ObjectType(
    "example/Box",
    "example.Box",
    "Box",
    new TypeArguments([new GenericType("BoundT")]),
  );
  new WildcardExtendsTypeArgument(boundedPayload).acceptTypeArgumentVisitor(
    visitor,
  );
  assert.equal(visitor.containsWildcard(), false);
  assert.equal(visitor.containsWildcardSuperOrExtendsType(), true);
  assert.equal(visitor.containsGeneric(), true);

  visitor.init();
  new WildcardSuperTypeArgument(ObjectType.TYPE_OBJECT).acceptTypeArgumentVisitor(
    visitor,
  );
  assert.equal(visitor.containsWildcardSuperOrExtendsType(), true);
  assert.equal(visitor.containsGeneric(), false);

  visitor.init();
  assertJavaError(
    () =>
      new WildcardExtendsTypeArgument(
        null as unknown as ObjectType,
      ).acceptTypeArgumentVisitor(visitor),
    "NullPointerException",
  );
  assert.equal(visitor.containsWildcardSuperOrExtendsType(), true);
});

test("GenerateParameterSuffixNameVisitor preserves exact suffix and retained no-op state", () => {
  const visitor = new GenerateParameterSuffixNameVisitor();
  assert.equal(visitor.getSuffix(), null);

  const primitiveCases = [
    [PrimitiveType.TYPE_BYTE, "Byte"],
    [PrimitiveType.TYPE_CHAR, "Char"],
    [PrimitiveType.TYPE_DOUBLE, "Double"],
    [PrimitiveType.TYPE_FLOAT, "Float"],
    [PrimitiveType.TYPE_INT, "Int"],
    [PrimitiveType.TYPE_LONG, "Long"],
    [PrimitiveType.TYPE_SHORT, "Short"],
    [PrimitiveType.TYPE_BOOLEAN, "Boolean"],
    [PrimitiveType.MAYBE_CHAR_TYPE, "Int"],
    [PrimitiveType.MAYBE_BOOLEAN_TYPE, "Boolean"],
  ] as const;

  for (const [type, suffix] of primitiveCases) {
    type.acceptTypeArgumentVisitor(visitor);
    assert.equal(visitor.getSuffix(), suffix);
  }

  PrimitiveType.TYPE_VOID.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getSuffix(), "Boolean");
  DiamondTypeArgument.DIAMOND.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getSuffix(), "Boolean");
  WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getSuffix(), "Boolean");
  new TypeArguments([new GenericType("Ignored")]).acceptTypeArgumentVisitor(
    visitor,
  );
  assert.equal(visitor.getSuffix(), "Boolean");

  const object = new ObjectType("example/Value", "example.Value", "Value");
  object.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getSuffix(), "Value");

  const inner = new InnerObjectType(
    "example/Value$Part",
    "example.Value.Part",
    "Part",
    object,
  );
  inner.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getSuffix(), "Part");

  new GenericType("T").acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getSuffix(), "T");
  assertJavaError(
    () => visitor.visitPrimitiveType(null as unknown as PrimitiveType),
    "NullPointerException",
  );
  assert.equal(visitor.getSuffix(), "T");
});

test("PopulateBlackListNamesVisitor mutates only the caller-owned set without recursive visits", () => {
  const names = new Set<string>();
  const visitor = new PopulateBlackListNamesVisitor(names);
  const nestedGeneric = new GenericType("Nested");
  const object = new ObjectType(
    "example/Value",
    "example.Value",
    "Value",
    new TypeArguments([nestedGeneric]),
  );
  const outer = new ObjectType("example/Outer", "example.Outer", "Outer");
  const inner = new InnerObjectType(
    "example/Outer$Inner",
    "example.Outer.Inner",
    "Inner",
    new TypeArguments([new GenericType("InnerNested")]),
    outer,
  );

  object.acceptTypeArgumentVisitor(visitor);
  object.acceptTypeArgumentVisitor(visitor);
  inner.acceptTypeArgumentVisitor(visitor);
  new GenericType("T").acceptTypeArgumentVisitor(visitor);

  assert.equal(names.size, 3);
  assert.equal(names.has("Value"), true);
  assert.equal(names.has("Inner"), true);
  assert.equal(names.has("T"), true);
  assert.equal(names.has("Nested"), false);
  assert.equal(names.has("InnerNested"), false);
  assert.equal(names.has("Outer"), false);

  new TypeArguments([new GenericType("ListOnly")]).acceptTypeArgumentVisitor(
    visitor,
  );
  assert.equal(names.has("ListOnly"), false);

  const nullableName = new ObjectType(
    "example/Anonymous",
    null,
    null as unknown as string,
  );
  nullableName.acceptTypeArgumentVisitor(visitor);
  assert.equal((names as Set<string | null>).has(null), true);

  const events: string[] = [];
  class TrackingObjectType extends ObjectType {
    public override getName(): string {
      events.push("name");
      return super.getName();
    }
  }
  const nullSetVisitor = new PopulateBlackListNamesVisitor(null);
  assertJavaError(
    () =>
      new TrackingObjectType(
        "example/Tracked",
        "example.Tracked",
        "Tracked",
      ).acceptTypeArgumentVisitor(nullSetVisitor),
    "NullPointerException",
  );
  assert.deepEqual(events, ["name"]);

  assertJavaError(
    () => visitor.visitObjectType(null as unknown as ObjectType),
    "NullPointerException",
  );
});
