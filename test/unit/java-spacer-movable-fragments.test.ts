import assert from "node:assert/strict";
import test from "node:test";

import { EndMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/EndMovableBlockFragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import type { FragmentVisitor } from "../../src/org/jd/core/v1/model/fragment/FragmentVisitor.ts";
import { SpacerBetweenMovableBlocksFragment } from "../../src/org/jd/core/v1/model/fragment/SpacerBetweenMovableBlocksFragment.ts";
import { StartMovableBlockFragment } from "../../src/org/jd/core/v1/model/fragment/StartMovableBlockFragment.ts";
import { EndMovableJavaBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndMovableJavaBlockFragment.ts";
import type { JavaFragment } from "../../src/org/jd/core/v1/model/javafragment/JavaFragment.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";
import { SpaceSpacerFragment } from "../../src/org/jd/core/v1/model/javafragment/SpaceSpacerFragment.ts";
import { SpacerBetweenMembersFragment } from "../../src/org/jd/core/v1/model/javafragment/SpacerBetweenMembersFragment.ts";
import { SpacerFragment } from "../../src/org/jd/core/v1/model/javafragment/SpacerFragment.ts";
import { StartMovableJavaBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartMovableJavaBlockFragment.ts";

class TestStartMovableJavaBlockFragment extends StartMovableJavaBlockFragment {
  public constructor(type: number) {
    super(type);
  }
}

function assertStartConstructorIsProtected(): void {
  // @ts-expect-error Java exposes the constructor only to subclasses and the three singletons.
  new StartMovableJavaBlockFragment(4);
}
void assertStartConstructorIsProtected;

function fragmentVisitor(calls: Array<[string, Fragment]>): FragmentVisitor {
  return {
    visitFlexibleFragment(fragment) {
      calls.push(["FlexibleFragment", fragment]);
    },
    visitEndFlexibleBlockFragment(fragment) {
      calls.push(["EndFlexibleBlockFragment", fragment]);
    },
    visitEndMovableBlockFragment(fragment) {
      calls.push(["EndMovableBlockFragment", fragment]);
    },
    visitSpacerBetweenMovableBlocksFragment(fragment) {
      calls.push(["SpacerBetweenMovableBlocksFragment", fragment]);
    },
    visitStartFlexibleBlockFragment(fragment) {
      calls.push(["StartFlexibleBlockFragment", fragment]);
    },
    visitStartMovableBlockFragment(fragment) {
      calls.push(["StartMovableBlockFragment", fragment]);
    },
    visitFixedFragment(fragment) {
      calls.push(["FixedFragment", fragment]);
    },
  };
}

function javaFragmentVisitor(
  calls: Array<[string, JavaFragment]>,
): JavaFragmentVisitor {
  return {
    visitEndBodyFragment() {},
    visitEndBlockInParameterFragment() {},
    visitEndBlockFragment() {},
    visitEndBodyInParameterFragment() {},
    visitEndMovableJavaBlockFragment(fragment) {
      calls.push(["EndMovableJavaBlockFragment", fragment]);
    },
    visitEndSingleStatementBlockFragment() {},
    visitEndStatementsBlockFragment() {},
    visitImportsFragment() {},
    visitLineNumberTokensFragment() {},
    visitSpacerBetweenMembersFragment(fragment) {
      calls.push(["SpacerBetweenMembersFragment", fragment]);
    },
    visitSpacerFragment(fragment) {
      calls.push(["SpacerFragment", fragment]);
    },
    visitSpaceSpacerFragment(fragment) {
      calls.push(["SpaceSpacerFragment", fragment]);
    },
    visitStartBlockFragment() {},
    visitStartBodyFragment() {},
    visitStartMovableJavaBlockFragment(fragment) {
      calls.push(["StartMovableJavaBlockFragment", fragment]);
    },
    visitStartSingleStatementBlockFragment() {},
    visitStartStatementsBlockFragment() {},
    visitStartStatementsDoWhileBlockFragment() {},
    visitStartStatementsInfiniteForBlockFragment() {},
    visitStartStatementsInfiniteWhileBlockFragment() {},
    visitStartStatementsTryBlockFragment() {},
    visitTokensFragment() {},
  };
}

test("Java spacer fragments preserve inherited state and exact Java-fragment dispatch", () => {
  const spacer = new SpacerFragment(
    0x1_0000_0001,
    0x1_0000_0002,
    0x1_0000_0003,
    0x1_0000_0004,
    "Spacer",
  );
  const spaceSpacer = new SpaceSpacerFragment(0, 1, 2, 3, null);
  const betweenMembers = new SpacerBetweenMembersFragment(0, 2, 4, 7, "Members");
  const calls: Array<[string, JavaFragment]> = [];
  const visitor = javaFragmentVisitor(calls);

  assert.ok(spacer instanceof FlexibleFragment);
  assert.ok(spaceSpacer instanceof SpacerFragment);
  assert.ok(betweenMembers instanceof SpacerBetweenMovableBlocksFragment);
  assert.deepEqual(
    [
      spacer.getMinimalLineCount(),
      spacer.getInitialLineCount(),
      spacer.getLineCount(),
      spacer.getMaximalLineCount(),
      spacer.getWeight(),
      spacer.getLabel(),
      spacer.toString(),
    ],
    [1, 2, 2, 3, 4, "Spacer", "{minimal-line-count=1, maximal-line-count=3, initial-line-count=2, line-count=2, weight=4, label='Spacer'}"],
  );
  assert.deepEqual(
    [spaceSpacer.getMinimalLineCount(), spaceSpacer.getLineCount(), spaceSpacer.getMaximalLineCount(), spaceSpacer.getWeight(), spaceSpacer.getLabel()],
    [0, 1, 2, 3, null],
  );
  betweenMembers.setInitialLineCount(0xffff_ffff);
  assert.deepEqual(
    [betweenMembers.getInitialLineCount(), betweenMembers.getLineCount(), betweenMembers.getLabel()],
    [-1, -1, "Members"],
  );

  spacer.accept(visitor);
  spaceSpacer.accept(visitor);
  betweenMembers.accept(visitor);

  assert.deepEqual(calls, [
    ["SpacerFragment", spacer],
    ["SpaceSpacerFragment", spaceSpacer],
    ["SpacerBetweenMembersFragment", betweenMembers],
  ]);
});

test("movable Java block sentinels preserve singleton identity, type values, state, and construction access", () => {
  const type = StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK;
  const field = StartMovableJavaBlockFragment.START_MOVABLE_FIELD_BLOCK;
  const method = StartMovableJavaBlockFragment.START_MOVABLE_METHOD_BLOCK;
  const end = EndMovableJavaBlockFragment.END_MOVABLE_BLOCK;
  const subclass = new TestStartMovableJavaBlockFragment(0x1_0000_0004);
  const separateEnd = new EndMovableJavaBlockFragment();

  assert.strictEqual(type, StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK);
  assert.strictEqual(field, StartMovableJavaBlockFragment.START_MOVABLE_FIELD_BLOCK);
  assert.strictEqual(method, StartMovableJavaBlockFragment.START_MOVABLE_METHOD_BLOCK);
  assert.notStrictEqual(type, field);
  assert.notStrictEqual(field, method);
  assert.notStrictEqual(type, method);
  assert.deepEqual([type.getType(), field.getType(), method.getType(), subclass.getType()], [1, 2, 3, 4]);
  assert.ok(type instanceof StartMovableBlockFragment);
  assert.ok(end instanceof EndMovableBlockFragment);
  assert.strictEqual(end, EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
  assert.notStrictEqual(end, separateEnd);
  assert.deepEqual(
    [type.getLineCount(), type.getLabel(), type.toString(), end.getLineCount(), end.getLabel(), end.toString()],
    [0, "Start movable block", "{start-movable-block}", 0, "End movable block", "{end-movable-block}"],
  );
});

test("Java fragments retain the inherited Fragment visitor dispatch beside Java-fragment dispatch", () => {
  const spacer = new SpacerFragment(0, 0, 0, 0, null);
  const spaceSpacer = new SpaceSpacerFragment(0, 0, 0, 0, null);
  const betweenMembers = new SpacerBetweenMembersFragment(0, 0, 0, 0, null);
  const start = StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK;
  const end = EndMovableJavaBlockFragment.END_MOVABLE_BLOCK;
  const fragmentCalls: Array<[string, Fragment]> = [];
  const javaCalls: Array<[string, JavaFragment]> = [];

  const ordinaryVisitor = fragmentVisitor(fragmentCalls);
  spacer.accept(ordinaryVisitor);
  spaceSpacer.accept(ordinaryVisitor);
  betweenMembers.accept(ordinaryVisitor);
  start.accept(ordinaryVisitor);
  end.accept(ordinaryVisitor);

  const javaVisitor = javaFragmentVisitor(javaCalls);
  spacer.accept(javaVisitor);
  spaceSpacer.accept(javaVisitor);
  betweenMembers.accept(javaVisitor);
  start.accept(javaVisitor);
  end.accept(javaVisitor);

  assert.deepEqual(fragmentCalls, [
    ["FlexibleFragment", spacer],
    ["FlexibleFragment", spaceSpacer],
    ["SpacerBetweenMovableBlocksFragment", betweenMembers],
    ["StartMovableBlockFragment", start],
    ["EndMovableBlockFragment", end],
  ]);
  assert.deepEqual(javaCalls, [
    ["SpacerFragment", spacer],
    ["SpaceSpacerFragment", spaceSpacer],
    ["SpacerBetweenMembersFragment", betweenMembers],
    ["StartMovableJavaBlockFragment", start],
    ["EndMovableJavaBlockFragment", end],
  ]);
});

test("Java spacer and movable accept methods fail only when a null visitor is dereferenced", () => {
  const fragments = [
    new SpacerFragment(0, 0, 0, 0, null),
    new SpaceSpacerFragment(0, 0, 0, 0, null),
    new SpacerBetweenMembersFragment(0, 0, 0, 0, null),
    StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK,
    EndMovableJavaBlockFragment.END_MOVABLE_BLOCK,
  ] as const;

  for (const fragment of fragments) {
    assert.throws(
      () => fragment.accept(null as unknown as FragmentVisitor),
      TypeError,
    );
    assert.throws(
      () => fragment.accept(null as unknown as JavaFragmentVisitor),
      TypeError,
    );
  }
});
