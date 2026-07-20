import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { TypeArgumentVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgumentVisitor.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";

class DerivedWildcardExtendsTypeArgument extends WildcardExtendsTypeArgument {}
class DerivedWildcardSuperTypeArgument extends WildcardSuperTypeArgument {}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

function assertInheritedDefaults(argument: BaseTypeArgument): void {
  assert.equal(argument.getTypeArgumentFirst(), argument);
  assert.equal(argument.typeArgumentSize(), 1);
  assert.equal(argument.isTypeArgumentList(), false);
  assert.equal(argument.isGenericTypeArgument(), false);
  assert.equal(argument.isInnerObjectTypeArgument(), false);
  assert.equal(argument.isObjectTypeArgument(), false);
  assert.equal(argument.isPrimitiveTypeArgument(), false);
  assert.equal(argument.isWildcardTypeArgument(), false);
  assertJavaError(() => argument.getTypeArgumentList(), "ClassCastException");
}

test("bounded wildcard arguments preserve payloads, inherited defaults, exact-class equality, hashes, and text", () => {
  const type1 = new ObjectType("example/T", "example.T", "T");
  const type2 = new ObjectType("example/T", "other.T", "OtherT");
  const otherType = ObjectType.TYPE_STRING;

  const extends1 = new WildcardExtendsTypeArgument(type1);
  const extends2 = new WildcardExtendsTypeArgument(type2);
  const extendsOther = new WildcardExtendsTypeArgument(otherType);
  const super1 = new WildcardSuperTypeArgument(type1);
  const super2 = new WildcardSuperTypeArgument(type2);
  const superOther = new WildcardSuperTypeArgument(otherType);

  assert.equal(extends1.getType(), type1);
  assert.equal(super1.getType(), type1);
  assertInheritedDefaults(extends1);
  assertInheritedDefaults(super1);
  assert.equal(extends1.isWildcardExtendsTypeArgument(), true);
  assert.equal(extends1.isWildcardSuperTypeArgument(), false);
  assert.equal(super1.isWildcardExtendsTypeArgument(), false);
  assert.equal(super1.isWildcardSuperTypeArgument(), true);

  assert.equal(extends1.equals(extends1), true);
  assert.equal(extends1.equals(extends2), true);
  assert.equal(extends1.equals(extendsOther), false);
  assert.equal(extends1.equals(super1), false);
  assert.equal(super1.equals(super2), true);
  assert.equal(super1.equals(superOther), false);
  assert.equal(super1.equals(extends1), false);

  assert.equal(
    extends1.hashCode(),
    (957014778 + type1.hashCode()) | 0,
  );
  assert.equal(super1.hashCode(), (979510081 + type1.hashCode()) | 0);
  assert.equal(
    extends1.toString(),
    "WildcardExtendsTypeArgument{? extends ObjectType{example/T}}",
  );
  assert.equal(
    super1.toString(),
    "WildcardSuperTypeArgument{? super ObjectType{example/T}}",
  );

  const derivedExtends1 = new DerivedWildcardExtendsTypeArgument(type1);
  const derivedExtends2 = new DerivedWildcardExtendsTypeArgument(type2);
  const derivedSuper1 = new DerivedWildcardSuperTypeArgument(type1);
  const derivedSuper2 = new DerivedWildcardSuperTypeArgument(type2);
  assert.equal(extends1.equals(derivedExtends1), false);
  assert.equal(derivedExtends1.equals(extends1), false);
  assert.equal(derivedExtends1.equals(derivedExtends2), true);
  assert.equal(super1.equals(derivedSuper1), false);
  assert.equal(derivedSuper1.equals(super1), false);
  assert.equal(derivedSuper1.equals(derivedSuper2), true);

  const nullExtends1 = new WildcardExtendsTypeArgument(null);
  const nullExtends2 = new WildcardExtendsTypeArgument(null);
  const nullSuper1 = new WildcardSuperTypeArgument(null);
  const nullSuper2 = new WildcardSuperTypeArgument(null);
  assert.equal(nullExtends1.getType(), null);
  assert.equal(nullSuper1.getType(), null);
  assert.equal(nullExtends1.equals(nullExtends2), true);
  assert.equal(nullSuper1.equals(nullSuper2), true);
  assert.equal(nullExtends1.hashCode(), 957014778);
  assert.equal(nullSuper1.hashCode(), 979510081);
  assert.equal(
    nullExtends1.toString(),
    "WildcardExtendsTypeArgument{? extends null}",
  );
  assert.equal(nullSuper1.toString(), "WildcardSuperTypeArgument{? super null}");
});

test("bounded wildcard assignability follows the matching wildcard direction and direct Type branch", () => {
  const target = new ObjectType("example/T", "example.T", "T");
  const same = new ObjectType("example/T", "ignored", "Ignored");
  const other = new ObjectType("example/U", "example.U", "U");
  const extendsTarget = new WildcardExtendsTypeArgument(target);
  const superTarget = new WildcardSuperTypeArgument(target);

  assert.equal(
    extendsTarget.isTypeArgumentAssignableFrom(
      new Map(),
      new WildcardExtendsTypeArgument(same),
    ),
    true,
  );
  assert.equal(
    extendsTarget.isTypeArgumentAssignableFrom(
      new Map(),
      new WildcardExtendsTypeArgument(other),
    ),
    false,
  );
  assert.equal(
    extendsTarget.isTypeArgumentAssignableFrom(
      new Map(),
      new WildcardSuperTypeArgument(same),
    ),
    false,
  );
  assert.equal(extendsTarget.isTypeArgumentAssignableFrom(new Map(), same), true);
  assert.equal(extendsTarget.isTypeArgumentAssignableFrom(new Map(), other), false);
  assert.equal(
    extendsTarget.isTypeArgumentAssignableFrom(new Map(), DiamondTypeArgument.DIAMOND),
    false,
  );

  assert.equal(
    superTarget.isTypeArgumentAssignableFrom(
      new Map(),
      new WildcardSuperTypeArgument(same),
    ),
    true,
  );
  assert.equal(
    superTarget.isTypeArgumentAssignableFrom(
      new Map(),
      new WildcardSuperTypeArgument(other),
    ),
    false,
  );
  assert.equal(
    superTarget.isTypeArgumentAssignableFrom(
      new Map(),
      new WildcardExtendsTypeArgument(same),
    ),
    false,
  );
  assert.equal(superTarget.isTypeArgumentAssignableFrom(new Map(), same), true);
  assert.equal(superTarget.isTypeArgumentAssignableFrom(new Map(), other), false);
  assert.equal(
    superTarget.isTypeArgumentAssignableFrom(new Map(), DiamondTypeArgument.DIAMOND),
    false,
  );

  const bounds = new Map<string, BaseType>([["G", target]]);
  assert.equal(
    extendsTarget.isTypeArgumentAssignableFrom(bounds, new GenericType("G")),
    true,
  );
  assert.equal(
    superTarget.isTypeArgumentAssignableFrom(bounds, new GenericType("G")),
    true,
  );
});

test("bounded wildcard null failures preserve Java branch and argument-evaluation timing", () => {
  const target = new ObjectType("example/T", "example.T", "T");
  const extendsTarget = new WildcardExtendsTypeArgument(target);
  const superTarget = new WildcardSuperTypeArgument(target);

  assertJavaError(
    () =>
      extendsTarget.isTypeArgumentAssignableFrom(
        new Map(),
        null as unknown as BaseTypeArgument,
      ),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      superTarget.isTypeArgumentAssignableFrom(
        new Map(),
        null as unknown as BaseTypeArgument,
      ),
    "NullPointerException",
  );

  let extendsGetTypeCalled = false;
  const extendsCandidate = {
    isWildcardExtendsTypeArgument: () => true,
    getType: () => {
      extendsGetTypeCalled = true;
      return target;
    },
  } as unknown as BaseTypeArgument;
  assertJavaError(
    () =>
      new WildcardExtendsTypeArgument(null).isTypeArgumentAssignableFrom(
        new Map(),
        extendsCandidate,
      ),
    "NullPointerException",
  );
  assert.equal(extendsGetTypeCalled, true);

  let superGetTypeCalled = false;
  const superCandidate = {
    isWildcardSuperTypeArgument: () => true,
    getType: () => {
      superGetTypeCalled = true;
      return target;
    },
  } as unknown as BaseTypeArgument;
  assertJavaError(
    () =>
      new WildcardSuperTypeArgument(null).isTypeArgumentAssignableFrom(
        new Map(),
        superCandidate,
      ),
    "NullPointerException",
  );
  assert.equal(superGetTypeCalled, true);
});

test("bounded wildcard arguments dispatch exactly once to their matching visitor methods", () => {
  const type = ObjectType.TYPE_STRING;
  const extendsArgument = new WildcardExtendsTypeArgument(type);
  const superArgument = new WildcardSuperTypeArgument(type);
  const calls: BaseTypeArgument[] = [];
  const visitor: TypeArgumentVisitor = {
    visitTypeArguments: () => assert.fail("unexpected TypeArguments dispatch"),
    visitDiamondTypeArgument: () => assert.fail("unexpected diamond dispatch"),
    visitWildcardExtendsTypeArgument: (argument) => calls.push(argument),
    visitWildcardSuperTypeArgument: (argument) => calls.push(argument),
    visitWildcardTypeArgument: () => assert.fail("unexpected wildcard dispatch"),
    visitPrimitiveType: () => assert.fail("unexpected primitive dispatch"),
    visitObjectType: () => assert.fail("unexpected object dispatch"),
    visitInnerObjectType: () => assert.fail("unexpected inner-object dispatch"),
    visitGenericType: () => assert.fail("unexpected generic dispatch"),
  };

  extendsArgument.acceptTypeArgumentVisitor(visitor);
  superArgument.acceptTypeArgumentVisitor(visitor);

  assert.deepEqual(calls, [extendsArgument, superArgument]);
});
