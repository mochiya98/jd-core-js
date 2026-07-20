import assert from "node:assert/strict";
import test from "node:test";

import { observeTypeMakerExpressionOverloadMatching } from "../support/typeMakerExpressionOverloadFixture.ts";

test("TypeMaker matches overload candidates against expression types", () => {
  const observation = observeTypeMakerExpressionOverloadMatching();

  assert.deepEqual(observation, {
    singleShortCircuit: 1,
    zeroParameters: 0,
    methodStringMatches: 2,
    methodStringUnique: false,
    methodStringForceCast: true,
    methodObjectMatches: 1,
    methodObjectUnique: false,
    methodObjectForceCast: false,
    constructorStringMatches: 2,
    constructorStringUnique: false,
    constructorStringForceCast: true,
    constructorObjectMatches: 1,
    constructorObjectUnique: false,
    constructorObjectForceCast: false,
    primitiveMatches: 2,
    mixedKindMatches: 1,
    pairMatches: 2,
    pairEvents: ["first", "second", "first", "second"],
    rejectedPairMatches: 0,
    rejectedPairEvents: ["first", "first"],
    wrongArityMatches: 2,
    nullParametersError: "NullPointerException",
  });
});
