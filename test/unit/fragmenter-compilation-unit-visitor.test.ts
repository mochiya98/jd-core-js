import assert from "node:assert/strict";
import test from "node:test";

import { observeCompilationUnitVisitor } from "../support/fragmenterCompilationUnitVisitorObservations.ts";

test("CompilationUnitVisitor preserves annotation and element-value emission modes", () => {
  const observations = observeCompilationUnitVisitor();

  assert.equal(
    observations.inlineAnnotations,
    "fragments=|tokens=text:@;reference:A;text: ;text:@;reference:B",
  );
  assert.equal(
    observations.memberAnnotations,
    "fragments=TokensFragment[text:@;reference:A],SpaceSpacerFragment|tokens=text:@;reference:B",
  );
  assert.equal(
    observations.annotationValues,
    "fragments=|tokens=text:@;reference:Values;start:(;text:left;text: = ;number:2;text:, ;text:right;text: = ;start:{;number:1;text:, ;text:@;reference:Nested;end:};end:)",
  );
  assert.equal(observations.emptyElementArray, "fragments=|tokens=start:{;end:}");
  assert.equal(
    observations.failures,
    "NoSuchElementException,NoSuchElementException,NullPointerException",
  );
});

test("CompilationUnitVisitor preserves initializer chunking and ending selection", () => {
  const observations = observeCompilationUnitVisitor();

  assert.equal(observations.emptyArray, "fragments=|tokens=text:prefix;text:{}");
  assert.match(
    observations.elevenArray!,
    /^fragments=TokensFragment\[text:prefix\],StartBlockFragment,SpacerFragment,TokensFragment\[number:0;/,
  );
  assert.match(
    observations.elevenArray!,
    /number:9\],TokensFragment\[text:,\],SpaceSpacerFragment,SpacerFragment,TokensFragment\[number:10\],EndBlockFragment\|tokens=$/,
  );
  assert.equal(
    observations.parameterArray,
    "fragments=TokensFragment[text:prefix],StartBlockFragment,TokensFragment[number:0],EndBlockInParameterFragment,SpaceSpacerFragment|tokens=",
  );
});

test("CompilationUnitVisitor preserves local line-token asymmetry and reference forwarding", () => {
  const observations = observeCompilationUnitVisitor();

  assert.equal(
    observations.localDeclaration,
    "fragments=|tokens=keyword:final;text: ;keyword:int;text: ;line:7;text:plain;text:[];text:, ;text:set;text:[][];text: = ;line:8;number:3",
  );
  assert.doesNotMatch(observations.localDeclaration, /line:99/);
  assert.equal(observations.forwarding, "object,inner");
  assert.equal(
    observations.replacementTiming,
    "text:value;end:)|text:type;text: ;line:7;text:x",
  );
});
