import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopFlexibleFragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/AbstractNopFlexibleFragmentVisitor.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;
type Expect<Value extends true> = Value;
type Parameter<Method> = Method extends (value: infer Value) => void
  ? Value
  : never;

type Marker<Name extends string> = Fragment & { readonly kind: Name };
type FlexibleFragmentValue = Marker<"flexible">;
type EndFlexibleBlockFragmentValue = Marker<"end-flexible-block">;
type EndMovableBlockFragmentValue = Marker<"end-movable-block">;
type SpacerBetweenMovableBlocksFragmentValue = Marker<"movable-spacer">;
type StartFlexibleBlockFragmentValue = Marker<"start-flexible-block">;
type StartMovableBlockFragmentValue = Marker<"start-movable-block">;
type FixedFragmentValue = Marker<"fixed">;

type ConcreteFragmentVisitor = FragmentVisitor<
  FlexibleFragmentValue,
  EndFlexibleBlockFragmentValue,
  EndMovableBlockFragmentValue,
  SpacerBetweenMovableBlocksFragmentValue,
  StartFlexibleBlockFragmentValue,
  StartMovableBlockFragmentValue,
  FixedFragmentValue
>;

type VisitorMethodsAreExact = Expect<
  Equal<
    keyof ConcreteFragmentVisitor,
    | "visitFlexibleFragment"
    | "visitEndFlexibleBlockFragment"
    | "visitEndMovableBlockFragment"
    | "visitSpacerBetweenMovableBlocksFragment"
    | "visitStartFlexibleBlockFragment"
    | "visitStartMovableBlockFragment"
    | "visitFixedFragment"
  >
>;
type VisitorParametersAreExact = [
  Expect<
    Equal<
      Parameter<ConcreteFragmentVisitor["visitFlexibleFragment"]>,
      FlexibleFragmentValue
    >
  >,
  Expect<
    Equal<
      Parameter<ConcreteFragmentVisitor["visitEndFlexibleBlockFragment"]>,
      EndFlexibleBlockFragmentValue
    >
  >,
  Expect<
    Equal<
      Parameter<ConcreteFragmentVisitor["visitEndMovableBlockFragment"]>,
      EndMovableBlockFragmentValue
    >
  >,
  Expect<
    Equal<
      Parameter<
        ConcreteFragmentVisitor["visitSpacerBetweenMovableBlocksFragment"]
      >,
      SpacerBetweenMovableBlocksFragmentValue
    >
  >,
  Expect<
    Equal<
      Parameter<ConcreteFragmentVisitor["visitStartFlexibleBlockFragment"]>,
      StartFlexibleBlockFragmentValue
    >
  >,
  Expect<
    Equal<
      Parameter<ConcreteFragmentVisitor["visitStartMovableBlockFragment"]>,
      StartMovableBlockFragmentValue
    >
  >,
  Expect<
    Equal<
      Parameter<ConcreteFragmentVisitor["visitFixedFragment"]>,
      FixedFragmentValue
    >
  >,
];
type FragmentAcceptIsExact = Expect<
  Equal<Fragment["accept"], (visitor: FragmentVisitor) => void>
>;
type AbstractSurfaceIsExact = Expect<
  Equal<keyof AbstractNopFlexibleFragmentVisitor, keyof FragmentVisitor>
>;
type AbstractBaseIsAbstract = Expect<
  Equal<
    typeof AbstractNopFlexibleFragmentVisitor extends new () => object
      ? false
      : true,
    true
  >
>;

const completeVisitor: ConcreteFragmentVisitor = {
  visitFlexibleFragment() {},
  visitEndFlexibleBlockFragment() {},
  visitEndMovableBlockFragment() {},
  visitSpacerBetweenMovableBlocksFragment() {},
  visitStartFlexibleBlockFragment() {},
  visitStartMovableBlockFragment() {},
  visitFixedFragment() {},
};

const { visitFixedFragment: omittedVisitFixedFragment, ...visitorWithoutFixed } =
  completeVisitor;
void omittedVisitFixedFragment;
// @ts-expect-error Every Java FragmentVisitor overload must remain mandatory.
const incompleteVisitor: ConcreteFragmentVisitor = visitorWithoutFixed;
void incompleteVisitor;

// @ts-expect-error The Java base deliberately leaves two visitor methods abstract.
class IncompleteNopVisitor extends AbstractNopFlexibleFragmentVisitor {}
void IncompleteNopVisitor;

class NopVisitor extends AbstractNopFlexibleFragmentVisitor {
  public override visitFlexibleFragment(_fragment: Fragment): void {}

  public override visitSpacerBetweenMovableBlocksFragment(
    _fragment: Fragment,
  ): void {}
}

const concreteMethodNames = [
  "visitEndFlexibleBlockFragment",
  "visitEndMovableBlockFragment",
  "visitStartFlexibleBlockFragment",
  "visitStartMovableBlockFragment",
  "visitFixedFragment",
] as const;

test("Fragment supports all seven exact named dispatch targets", () => {
  const calls: string[] = [];
  const visitor: FragmentVisitor = {
    visitFlexibleFragment() { calls.push("FlexibleFragment"); },
    visitEndFlexibleBlockFragment() { calls.push("EndFlexibleBlockFragment"); },
    visitEndMovableBlockFragment() { calls.push("EndMovableBlockFragment"); },
    visitSpacerBetweenMovableBlocksFragment() {
      calls.push("SpacerBetweenMovableBlocksFragment");
    },
    visitStartFlexibleBlockFragment() { calls.push("StartFlexibleBlockFragment"); },
    visitStartMovableBlockFragment() { calls.push("StartMovableBlockFragment"); },
    visitFixedFragment() { calls.push("FixedFragment"); },
  };
  const fragments: Fragment[] = [
    { accept(value) { value.visitFlexibleFragment(this); } },
    { accept(value) { value.visitEndFlexibleBlockFragment(this); } },
    { accept(value) { value.visitEndMovableBlockFragment(this); } },
    { accept(value) { value.visitSpacerBetweenMovableBlocksFragment(this); } },
    { accept(value) { value.visitStartFlexibleBlockFragment(this); } },
    { accept(value) { value.visitStartMovableBlockFragment(this); } },
    { accept(value) { value.visitFixedFragment(this); } },
  ];

  for (const fragment of fragments) {
    fragment.accept(visitor);
  }

  assert.deepEqual(calls, [
    "FlexibleFragment",
    "EndFlexibleBlockFragment",
    "EndMovableBlockFragment",
    "SpacerBetweenMovableBlocksFragment",
    "StartFlexibleBlockFragment",
    "StartMovableBlockFragment",
    "FixedFragment",
  ]);
});

test("AbstractNopFlexibleFragmentVisitor exposes exactly the five Java no-op methods", () => {
  const visitor = new NopVisitor();
  const methods = visitor as unknown as Record<
    string,
    (value: unknown) => unknown
  >;

  assert.deepEqual(
    Object.getOwnPropertyNames(AbstractNopFlexibleFragmentVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [...concreteMethodNames].sort(),
  );
  assert.deepEqual(Object.keys(visitor), []);

  for (const methodName of concreteMethodNames) {
    assert.equal(methods[methodName]?.call(visitor, null), undefined);
  }
});

void (0 as unknown as VisitorMethodsAreExact);
void (0 as unknown as VisitorParametersAreExact);
void (0 as unknown as FragmentAcceptIsExact);
void (0 as unknown as AbstractSurfaceIsExact);
void (0 as unknown as AbstractBaseIsAbstract);
