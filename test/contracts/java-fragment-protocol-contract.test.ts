import assert from "node:assert/strict";
import test from "node:test";

import type { JavaFragment } from "../../src/org/jd/core/v1/model/javafragment/JavaFragment.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;
type Expect<Value extends true> = Value;
type Parameter<Method> = Method extends (value: infer Value) => void
  ? Value
  : never;

type Marker<Name extends string> = JavaFragment & { readonly kind: Name };
type EndBodyFragmentValue = Marker<"end-body">;
type EndBlockInParameterFragmentValue = Marker<"end-block-in-parameter">;
type EndBlockFragmentValue = Marker<"end-block">;
type EndBodyInParameterFragmentValue = Marker<"end-body-in-parameter">;
type EndMovableJavaBlockFragmentValue = Marker<"end-movable-java-block">;
type EndSingleStatementBlockFragmentValue = Marker<"end-single-statement-block">;
type EndStatementsBlockFragmentValue = Marker<"end-statements-block">;
type ImportsFragmentValue = Marker<"imports">;
type LineNumberTokensFragmentValue = Marker<"line-number-tokens">;
type SpacerBetweenMembersFragmentValue = Marker<"spacer-between-members">;
type SpacerFragmentValue = Marker<"spacer">;
type SpaceSpacerFragmentValue = Marker<"space-spacer">;
type StartBlockFragmentValue = Marker<"start-block">;
type StartBodyFragmentValue = Marker<"start-body">;
type StartMovableJavaBlockFragmentValue = Marker<"start-movable-java-block">;
type StartSingleStatementBlockFragmentValue = Marker<"start-single-statement-block">;
type StartStatementsBlockFragmentValue = Marker<"start-statements-block">;
type StartStatementsDoWhileBlockFragmentValue = Marker<"start-statements-do-while-block">;
type StartStatementsInfiniteForBlockFragmentValue = Marker<"start-statements-infinite-for-block">;
type StartStatementsInfiniteWhileBlockFragmentValue = Marker<"start-statements-infinite-while-block">;
type StartStatementsTryBlockFragmentValue = Marker<"start-statements-try-block">;
type TokensFragmentValue = Marker<"tokens">;

type ConcreteJavaFragmentVisitor = JavaFragmentVisitor<
  EndBodyFragmentValue,
  EndBlockInParameterFragmentValue,
  EndBlockFragmentValue,
  EndBodyInParameterFragmentValue,
  EndMovableJavaBlockFragmentValue,
  EndSingleStatementBlockFragmentValue,
  EndStatementsBlockFragmentValue,
  ImportsFragmentValue,
  LineNumberTokensFragmentValue,
  SpacerBetweenMembersFragmentValue,
  SpacerFragmentValue,
  SpaceSpacerFragmentValue,
  StartBlockFragmentValue,
  StartBodyFragmentValue,
  StartMovableJavaBlockFragmentValue,
  StartSingleStatementBlockFragmentValue,
  StartStatementsBlockFragmentValue,
  StartStatementsDoWhileBlockFragmentValue,
  StartStatementsInfiniteForBlockFragmentValue,
  StartStatementsInfiniteWhileBlockFragmentValue,
  StartStatementsTryBlockFragmentValue,
  TokensFragmentValue
>;

type VisitorMethodsAreExact = Expect<
  Equal<
    keyof ConcreteJavaFragmentVisitor,
    | "visitEndBodyFragment"
    | "visitEndBlockInParameterFragment"
    | "visitEndBlockFragment"
    | "visitEndBodyInParameterFragment"
    | "visitEndMovableJavaBlockFragment"
    | "visitEndSingleStatementBlockFragment"
    | "visitEndStatementsBlockFragment"
    | "visitImportsFragment"
    | "visitLineNumberTokensFragment"
    | "visitSpacerBetweenMembersFragment"
    | "visitSpacerFragment"
    | "visitSpaceSpacerFragment"
    | "visitStartBlockFragment"
    | "visitStartBodyFragment"
    | "visitStartMovableJavaBlockFragment"
    | "visitStartSingleStatementBlockFragment"
    | "visitStartStatementsBlockFragment"
    | "visitStartStatementsDoWhileBlockFragment"
    | "visitStartStatementsInfiniteForBlockFragment"
    | "visitStartStatementsInfiniteWhileBlockFragment"
    | "visitStartStatementsTryBlockFragment"
    | "visitTokensFragment"
  >
>;

type VisitorParametersAreExact = [
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitEndBodyFragment"]>, EndBodyFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitEndBlockInParameterFragment"]>, EndBlockInParameterFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitEndBlockFragment"]>, EndBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitEndBodyInParameterFragment"]>, EndBodyInParameterFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitEndMovableJavaBlockFragment"]>, EndMovableJavaBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitEndSingleStatementBlockFragment"]>, EndSingleStatementBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitEndStatementsBlockFragment"]>, EndStatementsBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitImportsFragment"]>, ImportsFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitLineNumberTokensFragment"]>, LineNumberTokensFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitSpacerBetweenMembersFragment"]>, SpacerBetweenMembersFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitSpacerFragment"]>, SpacerFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitSpaceSpacerFragment"]>, SpaceSpacerFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitStartBlockFragment"]>, StartBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitStartBodyFragment"]>, StartBodyFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitStartMovableJavaBlockFragment"]>, StartMovableJavaBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitStartSingleStatementBlockFragment"]>, StartSingleStatementBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitStartStatementsBlockFragment"]>, StartStatementsBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitStartStatementsDoWhileBlockFragment"]>, StartStatementsDoWhileBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitStartStatementsInfiniteForBlockFragment"]>, StartStatementsInfiniteForBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitStartStatementsInfiniteWhileBlockFragment"]>, StartStatementsInfiniteWhileBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitStartStatementsTryBlockFragment"]>, StartStatementsTryBlockFragmentValue>>,
  Expect<Equal<Parameter<ConcreteJavaFragmentVisitor["visitTokensFragment"]>, TokensFragmentValue>>,
];

type JavaFragmentAcceptIsExact = Expect<
  Equal<JavaFragment["accept"], (visitor: JavaFragmentVisitor) => void>
>;

const completeVisitor: ConcreteJavaFragmentVisitor = {
  visitEndBodyFragment() {},
  visitEndBlockInParameterFragment() {},
  visitEndBlockFragment() {},
  visitEndBodyInParameterFragment() {},
  visitEndMovableJavaBlockFragment() {},
  visitEndSingleStatementBlockFragment() {},
  visitEndStatementsBlockFragment() {},
  visitImportsFragment() {},
  visitLineNumberTokensFragment() {},
  visitSpacerBetweenMembersFragment() {},
  visitSpacerFragment() {},
  visitSpaceSpacerFragment() {},
  visitStartBlockFragment() {},
  visitStartBodyFragment() {},
  visitStartMovableJavaBlockFragment() {},
  visitStartSingleStatementBlockFragment() {},
  visitStartStatementsBlockFragment() {},
  visitStartStatementsDoWhileBlockFragment() {},
  visitStartStatementsInfiniteForBlockFragment() {},
  visitStartStatementsInfiniteWhileBlockFragment() {},
  visitStartStatementsTryBlockFragment() {},
  visitTokensFragment() {},
};

const { visitTokensFragment: omittedVisitTokensFragment, ...visitorWithoutTokens } =
  completeVisitor;
void omittedVisitTokensFragment;
// @ts-expect-error Every Java JavaFragmentVisitor overload must remain mandatory.
const incompleteVisitor: ConcreteJavaFragmentVisitor = visitorWithoutTokens;
void incompleteVisitor;

const dispatchMethods = [
  "visitEndBodyFragment",
  "visitEndBlockInParameterFragment",
  "visitEndBlockFragment",
  "visitEndBodyInParameterFragment",
  "visitEndMovableJavaBlockFragment",
  "visitEndSingleStatementBlockFragment",
  "visitEndStatementsBlockFragment",
  "visitImportsFragment",
  "visitLineNumberTokensFragment",
  "visitSpacerBetweenMembersFragment",
  "visitSpacerFragment",
  "visitSpaceSpacerFragment",
  "visitStartBlockFragment",
  "visitStartBodyFragment",
  "visitStartMovableJavaBlockFragment",
  "visitStartSingleStatementBlockFragment",
  "visitStartStatementsBlockFragment",
  "visitStartStatementsDoWhileBlockFragment",
  "visitStartStatementsInfiniteForBlockFragment",
  "visitStartStatementsInfiniteWhileBlockFragment",
  "visitStartStatementsTryBlockFragment",
  "visitTokensFragment",
] as const;

const dispatchTargets = [
  "EndBodyFragment",
  "EndBlockInParameterFragment",
  "EndBlockFragment",
  "EndBodyInParameterFragment",
  "EndMovableJavaBlockFragment",
  "EndSingleStatementBlockFragment",
  "EndStatementsBlockFragment",
  "ImportsFragment",
  "LineNumberTokensFragment",
  "SpacerBetweenMembersFragment",
  "SpacerFragment",
  "SpaceSpacerFragment",
  "StartBlockFragment",
  "StartBodyFragment",
  "StartMovableJavaBlockFragment",
  "StartSingleStatementBlockFragment",
  "StartStatementsBlockFragment",
  "StartStatementsDoWhileBlockFragment",
  "StartStatementsInfiniteForBlockFragment",
  "StartStatementsInfiniteWhileBlockFragment",
  "StartStatementsTryBlockFragment",
  "TokensFragment",
] as const;

test("JavaFragment supports all 22 exact named dispatch targets", () => {
  const calls: Array<{ target: string; fragment: JavaFragment }> = [];
  const visitor = Object.fromEntries(
    dispatchMethods.map((methodName, index) => [
      methodName,
      (fragment: JavaFragment) => {
        calls.push({ target: dispatchTargets[index]!, fragment });
      },
    ]),
  ) as unknown as JavaFragmentVisitor;

  const fragments = dispatchMethods.map<JavaFragment>((methodName) => ({
    accept(value) {
      const methods = value as unknown as Record<
        string,
        (fragment: JavaFragment) => void
      >;
      methods[methodName]!(this);
    },
  }));

  fragments.forEach((fragment) => fragment.accept(visitor));

  assert.deepEqual(
    calls.map(({ target }) => target),
    [...dispatchTargets],
  );
  assert.deepEqual(
    calls.map(({ fragment }) => fragment),
    fragments,
  );
});

void (0 as unknown as VisitorMethodsAreExact);
void (0 as unknown as VisitorParametersAreExact);
void (0 as unknown as JavaFragmentAcceptIsExact);
