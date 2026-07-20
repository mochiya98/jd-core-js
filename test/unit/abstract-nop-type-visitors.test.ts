import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopTypeArgumentVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/AbstractNopTypeArgumentVisitor.ts";
import { AbstractNopTypeVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/AbstractNopTypeVisitor.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgumentVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgumentVisitor.ts";
import type { TypeVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeVisitor.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;

type TypeVisitorMethodsAreExact = Expect<
  Equal<keyof AbstractNopTypeVisitor, keyof TypeVisitor>
>;
type TypeArgumentVisitorMethodsAreExact = Expect<
  Equal<keyof AbstractNopTypeArgumentVisitor, keyof TypeArgumentVisitor>
>;
type TypeVisitorBaseIsAbstract = Expect<
  Equal<typeof AbstractNopTypeVisitor extends new () => object ? false : true, true>
>;
type TypeArgumentVisitorBaseIsAbstract = Expect<
  Equal<
    typeof AbstractNopTypeArgumentVisitor extends new () => object ? false : true,
    true
  >
>;

class NopTypeVisitor extends AbstractNopTypeVisitor {}
class NopTypeArgumentVisitor extends AbstractNopTypeArgumentVisitor {}

function createUnreadableValue<Value>(): {
  readonly value: Value;
  readonly accessCount: () => number;
} {
  let count = 0;
  const value = new Proxy(
    {},
    {
      get() {
        count++;
        throw new Error("visitor read its argument");
      },
      set() {
        count++;
        throw new Error("visitor mutated its argument");
      },
      defineProperty() {
        count++;
        throw new Error("visitor defined a property on its argument");
      },
      deleteProperty() {
        count++;
        throw new Error("visitor deleted a property from its argument");
      },
    },
  ) as Value;

  return { value, accessCount: () => count };
}

test("AbstractNopTypeVisitor exposes every TypeVisitor method as an inert default", () => {
  const visitor = new NopTypeVisitor();
  const type = createUnreadableValue<Type>();
  const types = createUnreadableValue<BaseType>();

  assert.equal(visitor.visitPrimitiveType(type.value), undefined);
  assert.equal(visitor.visitObjectType(type.value), undefined);
  assert.equal(visitor.visitInnerObjectType(type.value), undefined);
  assert.equal(visitor.visitTypes(types.value), undefined);
  assert.equal(visitor.visitGenericType(type.value), undefined);
  assert.equal(type.accessCount(), 0);
  assert.equal(types.accessCount(), 0);
  assert.deepEqual(Object.keys(visitor), []);
  assert.deepEqual(
    Object.getOwnPropertyNames(AbstractNopTypeVisitor.prototype).sort(),
    [
      "constructor",
      "visitGenericType",
      "visitInnerObjectType",
      "visitObjectType",
      "visitPrimitiveType",
      "visitTypes",
    ].sort(),
  );
});

test("AbstractNopTypeArgumentVisitor exposes every TypeArgumentVisitor method as an inert default", () => {
  const visitor = new NopTypeArgumentVisitor();
  const argument = createUnreadableValue<BaseTypeArgument>();
  const type = createUnreadableValue<Type>();

  assert.equal(visitor.visitTypeArguments(argument.value), undefined);
  assert.equal(visitor.visitDiamondTypeArgument(argument.value), undefined);
  assert.equal(visitor.visitWildcardExtendsTypeArgument(argument.value), undefined);
  assert.equal(visitor.visitWildcardSuperTypeArgument(argument.value), undefined);
  assert.equal(visitor.visitWildcardTypeArgument(argument.value), undefined);
  assert.equal(visitor.visitPrimitiveType(type.value), undefined);
  assert.equal(visitor.visitObjectType(type.value), undefined);
  assert.equal(visitor.visitInnerObjectType(type.value), undefined);
  assert.equal(visitor.visitGenericType(type.value), undefined);
  assert.equal(argument.accessCount(), 0);
  assert.equal(type.accessCount(), 0);
  assert.deepEqual(Object.keys(visitor), []);
  assert.deepEqual(
    Object.getOwnPropertyNames(AbstractNopTypeArgumentVisitor.prototype).sort(),
    [
      "constructor",
      "visitDiamondTypeArgument",
      "visitGenericType",
      "visitInnerObjectType",
      "visitObjectType",
      "visitPrimitiveType",
      "visitTypeArguments",
      "visitWildcardExtendsTypeArgument",
      "visitWildcardSuperTypeArgument",
      "visitWildcardTypeArgument",
    ].sort(),
  );
});

void (0 as unknown as TypeVisitorMethodsAreExact);
void (0 as unknown as TypeArgumentVisitorMethodsAreExact);
void (0 as unknown as TypeVisitorBaseIsAbstract);
void (0 as unknown as TypeArgumentVisitorBaseIsAbstract);
