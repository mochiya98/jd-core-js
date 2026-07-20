import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopTokenVisitor } from "../../src/org/jd/core/v1/model/token/AbstractNopTokenVisitor.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import {
  createRecordingTokenVisitor,
  createTokenDispatchProbe,
  tokenDispatchMethods,
} from "../support/tokenDispatchHarness.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;
type Expect<Value extends true> = Value;
type Parameter<Method> = Method extends (value: infer Value) => void
  ? Value
  : never;

type Marker<Name extends string> = Token & { readonly kind: Name };
type BooleanConstantTokenValue = Marker<"boolean-constant">;
type CharacterConstantTokenValue = Marker<"character-constant">;
type DeclarationTokenValue = Marker<"declaration">;
type EndBlockTokenValue = Marker<"end-block">;
type EndMarkerTokenValue = Marker<"end-marker">;
type KeywordTokenValue = Marker<"keyword">;
type LineNumberTokenValue = Marker<"line-number">;
type NewLineTokenValue = Marker<"new-line">;
type NumericConstantTokenValue = Marker<"numeric-constant">;
type ReferenceTokenValue = Marker<"reference">;
type StartBlockTokenValue = Marker<"start-block">;
type StartMarkerTokenValue = Marker<"start-marker">;
type StringConstantTokenValue = Marker<"string-constant">;
type TextTokenValue = Marker<"text">;

type ConcreteTokenVisitor = TokenVisitor<
  BooleanConstantTokenValue,
  CharacterConstantTokenValue,
  DeclarationTokenValue,
  EndBlockTokenValue,
  EndMarkerTokenValue,
  KeywordTokenValue,
  LineNumberTokenValue,
  NewLineTokenValue,
  NumericConstantTokenValue,
  ReferenceTokenValue,
  StartBlockTokenValue,
  StartMarkerTokenValue,
  StringConstantTokenValue,
  TextTokenValue
>;

type VisitorMethodsAreExact = Expect<
  Equal<keyof ConcreteTokenVisitor, (typeof tokenDispatchMethods)[number]>
>;
type VisitorParametersAreExact = [
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitBooleanConstantToken"]>, BooleanConstantTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitCharacterConstantToken"]>, CharacterConstantTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitDeclarationToken"]>, DeclarationTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitEndBlockToken"]>, EndBlockTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitEndMarkerToken"]>, EndMarkerTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitKeywordToken"]>, KeywordTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitLineNumberToken"]>, LineNumberTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitNewLineToken"]>, NewLineTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitNumericConstantToken"]>, NumericConstantTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitReferenceToken"]>, ReferenceTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitStartBlockToken"]>, StartBlockTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitStartMarkerToken"]>, StartMarkerTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitStringConstantToken"]>, StringConstantTokenValue>>,
  Expect<Equal<Parameter<ConcreteTokenVisitor["visitTextToken"]>, TextTokenValue>>,
];
type TokenAcceptIsExact = Expect<
  Equal<Token["accept"], (visitor: TokenVisitor) => void>
>;
type AbstractSurfaceIsExact = Expect<
  Equal<keyof AbstractNopTokenVisitor, keyof TokenVisitor>
>;
type AbstractBaseIsAbstract = Expect<
  Equal<
    typeof AbstractNopTokenVisitor extends new () => object ? false : true,
    true
  >
>;

const completeVisitor: ConcreteTokenVisitor = {
  visitBooleanConstantToken() {},
  visitCharacterConstantToken() {},
  visitDeclarationToken() {},
  visitEndBlockToken() {},
  visitEndMarkerToken() {},
  visitKeywordToken() {},
  visitLineNumberToken() {},
  visitNewLineToken() {},
  visitNumericConstantToken() {},
  visitReferenceToken() {},
  visitStartBlockToken() {},
  visitStartMarkerToken() {},
  visitStringConstantToken() {},
  visitTextToken() {},
};

const { visitTextToken: omittedVisitTextToken, ...visitorWithoutText } =
  completeVisitor;
void omittedVisitTextToken;
// @ts-expect-error Every Java TokenVisitor overload must remain mandatory.
const incompleteVisitor: ConcreteTokenVisitor = visitorWithoutText;
void incompleteVisitor;

class NopVisitor extends AbstractNopTokenVisitor {}

test("Token supports all 14 exact named dispatch targets with caller identity", () => {
  const { calls, visitor } = createRecordingTokenVisitor();
  const tokens = tokenDispatchMethods.map(createTokenDispatchProbe);

  tokens.forEach((token) => token.accept(visitor));

  assert.deepEqual(
    calls.map(({ method }) => method),
    [...tokenDispatchMethods],
  );
  assert.deepEqual(
    calls.map(({ token }) => token),
    tokens,
  );
});

test("token dispatch probes fail at the null visitor dereference", () => {
  for (const method of tokenDispatchMethods) {
    const token = createTokenDispatchProbe(method);
    assert.throws(
      () => token.accept(null as unknown as TokenVisitor),
      TypeError,
    );
  }
});

test("AbstractNopTokenVisitor exposes exactly 14 inert Java methods", () => {
  const visitor = new NopVisitor();
  const methods = visitor as unknown as Record<
    string,
    (value: unknown) => unknown
  >;

  assert.deepEqual(
    Object.getOwnPropertyNames(AbstractNopTokenVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [...tokenDispatchMethods].sort(),
  );
  assert.deepEqual(Object.keys(visitor), []);

  for (const methodName of tokenDispatchMethods) {
    assert.equal(methods[methodName]?.call(visitor, null), undefined);
  }
});

void (0 as unknown as VisitorMethodsAreExact);
void (0 as unknown as VisitorParametersAreExact);
void (0 as unknown as TokenAcceptIsExact);
void (0 as unknown as AbstractSurfaceIsExact);
void (0 as unknown as AbstractBaseIsAbstract);
