import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { TypeParameterWithTypeBounds } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";
import { BindTypeParametersToNonWildcardTypeArgumentsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/BindTypeParametersToNonWildcardTypeArgumentsVisitor.ts";
import { PopulateBindingsWithTypeParameterVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/PopulateBindingsWithTypeParameterVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("PopulateBindingsWithTypeParameterVisitor mutates the caller maps in parameter order", () => {
  const visitor = new PopulateBindingsWithTypeParameterVisitor();
  const oldBinding = ObjectType.TYPE_STRING;
  const bindings = new Map<string | null, TypeArgument | null>([["T", oldBinding]]);
  const typeBounds = new Map<string | null, BaseType | null>();
  const bound = ObjectType.TYPE_OBJECT;
  const parameters = new TypeParameters(
    new TypeParameter("T"),
    new TypeParameterWithTypeBounds("U", bound),
    new TypeParameter(null),
  );

  visitor.init(bindings, typeBounds);
  parameters.accept(visitor);

  assert.equal(bindings.get("T"), null);
  assert.equal(bindings.get("U"), null);
  assert.equal(bindings.get(null), null);
  assert.equal(typeBounds.get("U"), bound);
  assert.deepEqual([...bindings.keys()], ["T", "U", null]);
  assert.deepEqual([...typeBounds.keys()], ["U"]);

  const replacementBindings = new Map<string | null, TypeArgument | null>();
  const replacementBounds = new Map<string | null, BaseType | null>();
  visitor.init(replacementBindings, replacementBounds);
  new TypeParameter("V").accept(visitor);
  assert.equal(replacementBindings.get("V"), null);
  assert.equal(bindings.has("V"), false);
});

test("PopulateBindingsWithTypeParameterVisitor preserves Java null failure timing", () => {
  const visitor = new PopulateBindingsWithTypeParameterVisitor();
  const bindings = new Map<string | null, TypeArgument | null>();

  visitor.init(bindings, null as unknown as Map<string | null, BaseType | null>);
  assertJavaError(
    () => new TypeParameterWithTypeBounds("T", ObjectType.TYPE_OBJECT).accept(visitor),
    "NullPointerException",
  );
  assert.equal(bindings.get("T"), null);

  visitor.init(
    null as unknown as Map<string | null, TypeArgument | null>,
    new Map<string | null, BaseType | null>(),
  );
  assertJavaError(() => new TypeParameter("T").accept(visitor), "NullPointerException");

  visitor.init(bindings, new Map<string | null, BaseType | null>());
  const parameters = new TypeParameters();
  parameters.add(null as unknown as TypeParameter);
  assertJavaError(() => parameters.accept(visitor), "NullPointerException");
});

test("BindTypeParametersToNonWildcardTypeArgumentsVisitor unwraps non-wildcard bindings", () => {
  const visitor = new BindTypeParametersToNonWildcardTypeArgumentsVisitor();
  const direct = ObjectType.TYPE_INTEGER;
  const extendsType = new GenericType("E");
  const superType = ObjectType.TYPE_OBJECT;
  const bindings = new Map<string | null, TypeArgument | null>([
    ["A", direct],
    ["B", new WildcardExtendsTypeArgument(extendsType)],
    ["C", new WildcardSuperTypeArgument(superType)],
  ]);

  visitor.init(bindings);
  new TypeParameter("A").accept(visitor);
  assert.equal(visitor.getTypeArgument(), direct);

  visitor.init(bindings);
  new TypeParameterWithTypeBounds("B", ObjectType.TYPE_OBJECT).accept(visitor);
  assert.equal(visitor.getTypeArgument(), extendsType);

  visitor.init(bindings);
  new TypeParameter("C").accept(visitor);
  assert.equal(visitor.getTypeArgument(), superType);

  visitor.init(bindings);
  new TypeParameters(new TypeParameter("A")).accept(visitor);
  const singletonList = visitor.getTypeArgument();
  assert.ok(singletonList instanceof TypeArguments);
  assert.equal(singletonList.size(), 1);
  assert.equal(singletonList.get(0), direct);

  visitor.init(bindings);
  new TypeParameters(
    new TypeParameter("A"),
    new TypeParameter("B"),
    new TypeParameter("C"),
  ).accept(visitor);
  const result = visitor.getTypeArgument();
  assert.ok(result instanceof TypeArguments);
  assert.equal(result.size(), 3);
  assert.equal(result.get(0), direct);
  assert.equal(result.get(1), extendsType);
  assert.equal(result.get(2), superType);
});

test("BindTypeParametersToNonWildcardTypeArgumentsVisitor stops on missing or wildcard bindings", () => {
  const visitor = new BindTypeParametersToNonWildcardTypeArgumentsVisitor();
  const bindings = new Map<string | null, TypeArgument | null>([
    ["A", ObjectType.TYPE_INTEGER],
    ["D", DiamondTypeArgument.DIAMOND],
    ["W", WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT],
    ["N", null],
  ]);

  for (const identifier of ["missing", "D", "W", "N"]) {
    visitor.init(bindings);
    new TypeParameter(identifier).accept(visitor);
    assert.equal(visitor.getTypeArgument(), null);
  }

  visitor.init(bindings);
  new TypeParameters(new TypeParameter("A"), new TypeParameter("missing")).accept(
    visitor,
  );
  assert.equal(visitor.getTypeArgument(), null);

  visitor.init(bindings);
  new TypeParameters().accept(visitor);
  const empty = visitor.getTypeArgument();
  assert.ok(empty instanceof TypeArguments);
  assert.equal(empty.size(), 0);
});

test("BindTypeParametersToNonWildcardTypeArgumentsVisitor preserves no-op and Java failure behavior", () => {
  const visitor = new BindTypeParametersToNonWildcardTypeArgumentsVisitor();
  const bindings = new Map<string | null, TypeArgument | null>([
    ["T", ObjectType.TYPE_STRING],
  ]);

  assert.equal(visitor.getTypeArgument(), null);
  visitor.init(bindings);
  new TypeParameter("T").accept(visitor);
  const retained = visitor.getTypeArgument();
  assert.equal(retained, ObjectType.TYPE_STRING);

  visitor.visitTypeArguments(new TypeArguments());
  visitor.visitPrimitiveType(null as never);
  assert.equal(visitor.getTypeArgument(), retained);

  assertJavaError(
    () => visitor.visitWildcardExtendsTypeArgument(null as never),
    "NullPointerException",
  );

  visitor.init(null as unknown as Map<string | null, TypeArgument | null>);
  assertJavaError(() => new TypeParameter("T").accept(visitor), "NullPointerException");

  const rawArguments = new TypeArguments();
  const rawBindings = new Map<string | null, TypeArgument | null>();
  rawBindings.set("bad", rawArguments as unknown as TypeArgument);
  visitor.init(rawBindings);
  new TypeParameter("bad").accept(visitor);
  assert.equal(visitor.getTypeArgument(), rawArguments);

  visitor.init(rawBindings);
  assertJavaError(
    () => new TypeParameters(new TypeParameter("bad")).accept(visitor),
    "ClassCastException",
  );

  visitor.init(bindings);
  const parameters = new TypeParameters();
  parameters.add(null as unknown as TypeParameter);
  assertJavaError(() => parameters.accept(visitor), "NullPointerException");
});
