import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { TypeArgumentVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgumentVisitor.ts";

class DerivedDiamondTypeArgument extends DiamondTypeArgument {
  public constructor() {
    super();
  }
}

if (false) {
  // @ts-expect-error Java exposes only the protected constructor and DIAMOND singleton.
  new DiamondTypeArgument();
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("DiamondTypeArgument preserves its singleton, inherited defaults, and universal assignability", () => {
  const diamond = DiamondTypeArgument.DIAMOND;
  const objectType = new ObjectType("example/Thing", "example.Thing", "Thing", diamond);

  assert.equal(DiamondTypeArgument.DIAMOND, diamond);
  assert.equal(diamond.constructor, DiamondTypeArgument);
  assert.equal(objectType.getTypeArguments(), diamond);
  assert.equal(diamond.getTypeArgumentFirst(), diamond);
  assert.equal(diamond.typeArgumentSize(), 1);
  assert.equal(diamond.isTypeArgumentList(), false);
  assert.equal(diamond.isGenericTypeArgument(), false);
  assert.equal(diamond.isInnerObjectTypeArgument(), false);
  assert.equal(diamond.isObjectTypeArgument(), false);
  assert.equal(diamond.isPrimitiveTypeArgument(), false);
  assert.equal(diamond.isWildcardExtendsTypeArgument(), false);
  assert.equal(diamond.isWildcardSuperTypeArgument(), false);
  assert.equal(diamond.isWildcardTypeArgument(), false);
  assert.equal(diamond.getType(), ObjectType.TYPE_UNDEFINED_OBJECT);
  assertJavaError(() => diamond.getTypeArgumentList(), "ClassCastException");

  assert.equal(
    diamond.isTypeArgumentAssignableFrom(new Map(), ObjectType.TYPE_STRING),
    true,
  );
  assert.equal(
    diamond.isTypeArgumentAssignableFrom(
      null as unknown as Map<string, BaseType>,
      null as unknown as BaseTypeArgument,
    ),
    true,
  );

  const derived = new DerivedDiamondTypeArgument();
  assert.notEqual(derived, diamond);
  assert.equal(
    derived.isTypeArgumentAssignableFrom(new Map(), ObjectType.TYPE_STRING),
    true,
  );
});

test("DiamondTypeArgument dispatches exactly once to the diamond visitor method", () => {
  const calls: BaseTypeArgument[] = [];
  const visitor: TypeArgumentVisitor = {
    visitTypeArguments: () => assert.fail("unexpected TypeArguments dispatch"),
    visitDiamondTypeArgument: (argument) => calls.push(argument),
    visitWildcardExtendsTypeArgument: () =>
      assert.fail("unexpected wildcard-extends dispatch"),
    visitWildcardSuperTypeArgument: () =>
      assert.fail("unexpected wildcard-super dispatch"),
    visitWildcardTypeArgument: () => assert.fail("unexpected wildcard dispatch"),
    visitPrimitiveType: () => assert.fail("unexpected primitive dispatch"),
    visitObjectType: () => assert.fail("unexpected object dispatch"),
    visitInnerObjectType: () => assert.fail("unexpected inner-object dispatch"),
    visitGenericType: () => assert.fail("unexpected generic dispatch"),
  };

  DiamondTypeArgument.DIAMOND.acceptTypeArgumentVisitor(visitor);

  assert.deepEqual(calls, [DiamondTypeArgument.DIAMOND]);
});
