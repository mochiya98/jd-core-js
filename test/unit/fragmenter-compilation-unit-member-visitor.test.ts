import assert from "node:assert/strict";
import test from "node:test";

import { observeCompilationUnitMemberVisitor } from "../support/fragmenterCompilationUnitMemberVisitorObservations.ts";

test("CompilationUnitVisitor emits fields and formal parameters with Java ordering", () => {
  const observations = observeCompilationUnitMemberVisitor();

  assert.match(observations.fieldDeclaration!, /keyword:public;text: ;keyword:protected;text: ;keyword:private;text: ;keyword:static;text: ;keyword:final;text: ;keyword:volatile;text: ;keyword:transient/);
  assert.match(observations.fieldDeclaration!, /declaration:2:sample\/Main:plain:I/);
  assert.match(observations.fieldDeclaration!, /declaration:2:sample\/Main:one:\[I;text:\[\]/);
  assert.match(observations.fieldDeclaration!, /declaration:2:sample\/Main:two:\[\[I;text:\[\]\[\]/);
  assert.match(observations.fieldDeclaration!, /declaration:2:sample\/Main:many:\[\[\[I;text:\[\]\[\]\[\]/);
  assert.equal(observations.syntheticField, "fragments=|tokens=|params=outer|context=sample/Main,Main");
  assert.match(observations.formalParameters!, /text:@;reference:1:sample\/Param:Param:null:sample\/Main;text: ;keyword:final;text: ;keyword:int;text: ;text:value/);
  assert.match(observations.formalParameters!, /text:@;reference:1:sample\/Vararg:Vararg:null:sample\/Main;text: ;reference:1:java\/lang\/String:String:null:sample\/Main;text:\[\];text:\.\.\. ;text:values/);
  assert.match(observations.formalParameters!, /\|params=value,values\|/);
});

test("CompilationUnitVisitor preserves executable body selection, suppression, and context restoration", () => {
  const observations = observeCompilationUnitMemberVisitor();

  assert.match(observations.constructorSingleLine!, /StartBodyFragment<Start single statement method body>/);
  assert.match(observations.constructorSingleLine!, /text:value;text:;/);
  assert.match(observations.constructorSingleLine!, /\|params=outer\|context=sample\/Main,Main$/);
  assert.doesNotMatch(observations.constructorEmptyBody!, /StartBodyFragment/);
  assert.match(observations.constructorEmptyBody!, /text: \;text:\{\}/);
  assert.doesNotMatch(observations.constructorWithoutStatements!, /StartBodyFragment/);
  assert.match(observations.constructorWithoutStatements!, /EndMovableJavaBlockFragment<End movable block>\|tokens=end:\);text: ;keyword:throws/);
  assert.match(observations.anonymousConstructor!, /StartBlockFragment<Start anonymous method body>/);
  assert.equal(observations.emptyAnonymousConstructor, "fragments=|tokens=|params=outer|context=sample/Main,Main");
  assert.equal(observations.noOutputAnonymousConstructor, "fragments=EndMovableJavaBlockFragment<End movable block>|tokens=|params=outer|context=sample/Main,Main");
  assert.match(observations.methodSingleLine!, /StartBodyFragment<Start single statement method body>/);
  assert.match(observations.methodSingleLine!, /keyword:return;text: ;line:11;text:value;text:;/);
  assert.doesNotMatch(observations.methodEmptyBody!, /StartBodyFragment/);
  assert.match(observations.methodEmptyBody!, /text: \;text:\{\}/);
  assert.match(observations.methodAccessOrder!, /keyword:public;text: ;keyword:protected;text: ;keyword:private;text: ;keyword:static;text: ;keyword:final;text: ;keyword:synchronized;text: ;keyword:native;text: ;keyword:abstract;text: ;keyword:strictfp;text: ;keyword:default/);
  assert.match(observations.methodDefaultValue!, /keyword:default;text: ;number:42/);
  assert.equal(observations.suppressedExecutables, "fragments=|tokens=|params=outer|context=sample/Main,Main");
});

test("CompilationUnitVisitor preserves initializer and member-list fragment topology", () => {
  const observations = observeCompilationUnitMemberVisitor();

  assert.match(observations.initializers!, /StartBodyFragment<Start method body>/);
  assert.match(observations.initializers!, /keyword:static/);
  assert.match(observations.memberOrdering!, /SpacerBetweenMembersFragment/);
  assert.equal(
    (observations.memberOrdering!.match(/SpacerBetweenMembersFragment/g) ?? []).length,
    1,
  );
  assert.equal(observations.bodyForwarding, observations.memberOrdering);
});
