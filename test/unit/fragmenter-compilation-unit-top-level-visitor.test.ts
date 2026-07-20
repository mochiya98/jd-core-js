import assert from "node:assert/strict";
import test from "node:test";

import {
  observeDefaultListEnumConstants,
  observeCompilationUnitModuleHelperHooks,
  observeCompilationUnitTopLevelVisitor,
} from "../support/fragmenterCompilationUnitTopLevelVisitorObservations.ts";

const observations = observeCompilationUnitTopLevelVisitor();

test("CompilationUnitVisitor rolls empty top-level bodies back to compact braces", () => {
  for (const key of ["classEmpty", "interfaceEmpty", "annotationEmpty"] as const) {
    assert.match(observations[key], /text:\{\}/);
    assert.doesNotMatch(observations[key], /StartBodyFragment/);
  }
});

test("CompilationUnitVisitor resets and orders package, imports, and the main declaration", () => {
  assert.equal(observations.compilationUnit.startsWith("TokensFragment[keyword:package"), true);
  assert.equal(observations.compilationUnit.includes("TokensFragment[text:;]"), false);
  assert.match(
    observations.compilationUnit,
    /TokensFragment\[keyword:package.*ImportsFragment.*StartMovableJavaBlockFragment/,
  );
});

test("CompilationUnitVisitor preserves enum and module directive grouping", () => {
  assert.match(observations.enumWithBody, /LineNumberTokensFragment\[line:3;declaration:2:A\]/);
  assert.match(observations.enumWithBody, /TokensFragment\[text:;\],EndMovableJavaBlockFragment,SpacerBetweenMembersFragment/);
  const defaultListConstants = observeDefaultListEnumConstants();
  assert.match(
    defaultListConstants,
    /LineNumberTokensFragment\[line:5;declaration:2:ONE\]/,
  );
  assert.match(
    defaultListConstants,
    /LineNumberTokensFragment\[line:6;declaration:2:TWO\]/,
  );
  assert.match(observations.module, /keyword:requires.*newline:2;keyword:exports.*newline:2;keyword:opens.*newline:2;keyword:uses.*newline:2;keyword:provides/);
});

test("CompilationUnitVisitor emits top-level spacing, suppression, and access markers", () => {
  assert.match(observations.typeDeclarations, /EndMovableJavaBlockFragment,SpacerBetweenMembersFragment,StartMovableJavaBlockFragment/);
  assert.equal(observations.syntheticSuppression, "|tokens=");
  assert.match(observations.accessFlags, /start-marker:1;text:\/\* synthetic \*\/;end-marker:1/);
  assert.match(observations.accessFlags, /start-marker:1;text:\/\* bridge \*\/;end-marker:1/);
});


test("CompilationUnitVisitor preserves module null values and dereference timing", () => {
  assert.match(observations.moduleNullTargetName, /reference:6:null/);
  assert.match(observations.moduleNullRequire, /^NullPointerException.*\|tokens=keyword:requires$/);
  assert.match(observations.moduleNullExportEntry, /^NullPointerException.*\|tokens=keyword:exports;text: $/);
  assert.match(observations.moduleNullExportName, /^NullPointerException.*\|tokens=keyword:exports;text: $/);
  assert.match(observations.moduleNullUse, /^NullPointerException.*\|tokens=keyword:uses;text: $/);
  assert.match(observations.moduleNullProvideEntry, /^NullPointerException.*\|tokens=keyword:provides;text: $/);
  assert.match(observations.moduleNullServiceInterface, /^NullPointerException.*\|tokens=keyword:provides;text: $/);
});


test("CompilationUnitVisitor keeps per-directive protected module hooks", () => {
  assert.equal(
    observeCompilationUnitModuleHelperHooks(),
    "requires,exports,opens,uses,provides",
  );
});
