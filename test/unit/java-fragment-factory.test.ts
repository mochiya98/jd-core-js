import assert from "node:assert/strict";
import test from "node:test";

import type { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import { EndBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBlockFragment.ts";
import { EndBodyFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBodyFragment.ts";
import { EndSingleStatementBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndSingleStatementBlockFragment.ts";
import { EndStatementsBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndStatementsBlockFragment.ts";
import { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { StartBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartBlockFragment.ts";
import { StartBodyFragment } from "../../src/org/jd/core/v1/model/javafragment/StartBodyFragment.ts";
import { StartSingleStatementBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartSingleStatementBlockFragment.ts";
import {
  StartStatementsBlockFragment,
  type StartStatementsBlockFragmentGroup,
} from "../../src/org/jd/core/v1/model/javafragment/StartStatementsBlockFragment.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { JavaFragmentFactory } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/util/JavaFragmentFactory.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

type Descriptor = readonly [
  string,
  number,
  number,
  number,
  number,
  string | null,
];

const MAX = 2_147_483_647;

function descriptor(fragment: Fragment): Descriptor {
  const flexible = fragment as FlexibleFragment;
  return [
    fragment.constructor.name,
    flexible.getMinimalLineCount(),
    flexible.getInitialLineCount(),
    flexible.getMaximalLineCount(),
    flexible.getWeight(),
    flexible.getLabel(),
  ];
}

function expectSequence(
  fragments: DefaultList<Fragment>,
  expected: readonly Descriptor[],
): void {
  assert.deepEqual(Array.from(fragments, descriptor), expected);
}

function collect(action: (fragments: DefaultList<Fragment>) => void): DefaultList<Fragment> {
  const fragments = new DefaultList<Fragment>();
  action(fragments);
  return fragments;
}

test("factory spacer and singleton helpers emit exact ordered fragments", () => {
  const cases: ReadonlyArray<readonly [
    string,
    (fragments: DefaultList<Fragment>) => void,
    readonly Descriptor[],
  ]> = [
    ["afterPackage", JavaFragmentFactory.addSpacerAfterPackage, [
      ["SpacerFragment", 0, 1, 1, 0, "Spacer after package"],
      ["SpacerFragment", 0, 1, 1, 1, "Second spacer after package"],
    ]],
    ["afterImports", JavaFragmentFactory.addSpacerAfterImports, [
      ["SpacerFragment", 0, 1, 1, 1, "Spacer after imports"],
    ]],
    ["beforeMain", JavaFragmentFactory.addSpacerBeforeMainDeclaration, [
      ["SpacerFragment", 0, 0, MAX, 5, "Spacer before main declaration"],
    ]],
    ["afterEndStatements", JavaFragmentFactory.addSpacerAfterEndStatementsBlock, [
      ["SpacerFragment", 0, 0, MAX, 11, "Spacer after end statement block"],
    ]],
    ["afterMemberAnnotations", JavaFragmentFactory.addSpacerAfterMemberAnnotations, [
      ["SpaceSpacerFragment", 0, 1, 1, 10, "Spacer after member annotations"],
    ]],
    ["afterSwitchLabel", JavaFragmentFactory.addSpacerAfterSwitchLabel, [
      ["TokensFragment", 0, 0, 0, 0, "Tokens"],
      ["SpaceSpacerFragment", 0, 1, 1, 16, "Spacer after switch label"],
    ]],
    ["betweenSwitchLabels", JavaFragmentFactory.addSpacerBetweenSwitchLabels, [
      ["SpaceSpacerFragment", 0, 1, 1, 16, "Spacer between switch label"],
    ]],
    ["beforeExtends", JavaFragmentFactory.addSpacerBeforeExtends, [
      ["SpaceSpacerFragment", 0, 0, 1, 2, "Spacer before extends"],
    ]],
    ["beforeImplements", JavaFragmentFactory.addSpacerBeforeImplements, [
      ["SpaceSpacerFragment", 0, 0, 1, 2, "Spacer before implements"],
    ]],
    ["betweenFieldDeclarators", JavaFragmentFactory.addSpacerBetweenFieldDeclarators, [
      ["TokensFragment", 0, 0, 0, 0, "Tokens"],
      ["SpacerFragment", 0, 0, 1, 10, "Spacer between field declarators"],
    ]],
    ["betweenMemberAnnotations", JavaFragmentFactory.addSpacerBetweenMemberAnnotations, [
      ["SpaceSpacerFragment", 0, 1, 1, 10, "Spacer between member annotations"],
    ]],
    ["betweenMembers", JavaFragmentFactory.addSpacerBetweenMembers, [
      ["SpacerBetweenMembersFragment", 0, 2, MAX, 7, "Spacer between members"],
    ]],
    ["betweenStatements", JavaFragmentFactory.addSpacerBetweenStatements, [
      ["SpaceSpacerFragment", 0, 1, MAX, 12, "Spacer between statements"],
    ]],
    ["betweenSwitchLabelBlock", JavaFragmentFactory.addSpacerBetweenSwitchLabelBlock, [
      ["SpacerFragment", 0, 1, 1, 17, "Spacer between switch label block"],
      ["SpacerFragment", 0, 0, MAX, 11, "Spacer between switch label block 2"],
    ]],
    ["afterSwitchBlock", JavaFragmentFactory.addSpacerAfterSwitchBlock, [
      ["TokensFragment", 0, 0, 0, 0, "Tokens"],
    ]],
    ["betweenArrayInitializer", JavaFragmentFactory.addSpacerBetweenArrayInitializerBlock, [
      ["TokensFragment", 0, 0, 0, 0, "Tokens"],
      ["SpaceSpacerFragment", 0, 0, MAX, 20, "Spacer between array initializer block"],
    ]],
    ["newLineArrayInitializer", JavaFragmentFactory.addNewLineBetweenArrayInitializerBlock, [
      ["SpacerFragment", 0, 1, 1, 22, "New line between array initializer block"],
    ]],
  ];

  for (const [name, action, expected] of cases) {
    assert.doesNotThrow(() => expectSequence(collect(action), expected), name);
  }

  const switchLabel = collect(JavaFragmentFactory.addSpacerAfterSwitchLabel);
  const switchBlock = collect(JavaFragmentFactory.addSpacerAfterSwitchBlock);
  const field = collect(JavaFragmentFactory.addSpacerBetweenFieldDeclarators);
  const array = collect(JavaFragmentFactory.addSpacerBetweenArrayInitializerBlock);
  assert.strictEqual(
    switchLabel.get(0),
    TokensFragment.START_DECLARATION_OR_STATEMENT_BLOCK,
  );
  assert.strictEqual(
    switchBlock.get(0),
    TokensFragment.END_DECLARATION_OR_STATEMENT_BLOCK,
  );
  assert.strictEqual(field.get(0), TokensFragment.COMMA);
  assert.strictEqual(array.get(0), TokensFragment.COMMA);
});

test("enum spacing preserves signed Java int input and singleton identity", () => {
  const fragments = new DefaultList<Fragment>();

  JavaFragmentFactory.addSpacerBetweenEnumValues(
    fragments,
    0x1_0000_0001,
  );

  expectSequence(fragments, [
    ["TokensFragment", 0, 0, 0, 0, "Tokens"],
    ["SpaceSpacerFragment", 0, 1, 1, 10, "Spacer between enum values"],
    ["SpacerFragment", 0, 0, MAX, 24, "Second spacer between enum values"],
  ]);
  assert.strictEqual(fragments.get(0), TokensFragment.COMMA);
});

test("factory end helpers preserve exact bounds, labels, order, and start identity", () => {
  const arrayStart = new StartBlockFragment(0, 0, 2, 1, "array-start");
  const arrayParameter = collect((fragments) =>
    JavaFragmentFactory.addEndArrayInitializerInParameter(fragments, arrayStart),
  );
  expectSequence(arrayParameter, [
    ["EndBlockInParameterFragment", 0, 0, 1, 20, "End array initializer"],
    ["SpaceSpacerFragment", 0, 0, MAX, 21, "End array initializer spacer in parameter"],
  ]);
  assert.strictEqual(arrayStart.getEndArrayInitializerBlockFragment(), arrayParameter.get(0));
  assert.strictEqual(
    (arrayParameter.get(0) as EndBlockFragment).getStartArrayInitializerBlockFragment(),
    arrayStart,
  );

  const directArrayStart = new StartBlockFragment(0, 0, 2, 1, "array-start");
  const directArray = collect((fragments) =>
    JavaFragmentFactory.addEndArrayInitializer(fragments, directArrayStart),
  );
  expectSequence(directArray, [
    ["EndBlockFragment", 0, 0, MAX, 20, "End array initializer"],
  ]);
  assert.strictEqual(directArrayStart.getEndArrayInitializerBlockFragment(), directArray.get(0));

  const bodyCases: ReadonlyArray<readonly [
    string,
    (fragments: DefaultList<Fragment>, start: StartBodyFragment) => void,
    Descriptor,
  ]> = [
    ["singleMethod", JavaFragmentFactory.addEndSingleStatementMethodBody,
      ["EndBodyFragment", 0, 1, 1, 8, "End single statement method body"]],
    ["method", JavaFragmentFactory.addEndMethodBody,
      ["EndBodyFragment", 0, 1, 1, 8, "End method body"]],
    ["type", JavaFragmentFactory.addEndTypeBody,
      ["EndBodyFragment", 0, 1, 1, 3, "End type body"]],
    ["subtype", JavaFragmentFactory.addEndSubTypeBody,
      ["EndBodyFragment", 0, 1, 1, 10, "End sub type body"]],
  ];
  for (const [name, action, expected] of bodyCases) {
    const start = new StartBodyFragment(0, 1, 2, 0, name);
    const fragments = collect((target) => action(target, start));
    expectSequence(fragments, [expected]);
    assert.strictEqual(start.getEndBodyFragment(), fragments.get(0), name);
    assert.strictEqual((fragments.get(0) as EndBodyFragment).getStartBodyFragment(), start, name);
  }

  const subtypeStart = new StartBodyFragment(0, 1, 2, 0, "subtype");
  const subtypeParameter = collect((fragments) =>
    JavaFragmentFactory.addEndSubTypeBodyInParameter(fragments, subtypeStart),
  );
  expectSequence(subtypeParameter, [
    ["EndBodyInParameterFragment", 0, 1, 1, 10, "End sub type body in parameter"],
    ["SpaceSpacerFragment", 0, 0, MAX, 13, "End sub type body spacer in parameter"],
  ]);
  assert.strictEqual(subtypeStart.getEndBodyFragment(), subtypeParameter.get(0));

  const initializerStart = new StartBlockFragment(0, 1, 2, 0, "initializer");
  const initializer = collect((fragments) =>
    JavaFragmentFactory.addEndInstanceInitializerBlock(fragments, initializerStart),
  );
  expectSequence(initializer, [
    ["EndBlockFragment", 0, 1, 1, 8, "End anonymous method body"],
  ]);
  assert.strictEqual(initializerStart.getEndArrayInitializerBlockFragment(), initializer.get(0));

  const lambdaParameterStart = new StartBlockFragment(0, 1, 2, 0, "lambda");
  const lambdaParameter = collect((fragments) =>
    JavaFragmentFactory.addEndStatementsInLambdaBlockInParameter(
      fragments,
      lambdaParameterStart,
    ),
  );
  expectSequence(lambdaParameter, [
    ["EndBlockInParameterFragment", 0, 1, 2, 15, "End statements in lambda block spacer in parameter"],
    ["SpaceSpacerFragment", 0, 0, MAX, 15, "End statements in lambda block spacer in parameter"],
  ]);
  assert.strictEqual(lambdaParameterStart.getEndArrayInitializerBlockFragment(), lambdaParameter.get(0));

  const lambdaStart = new StartBlockFragment(0, 1, 2, 0, "lambda");
  const lambda = collect((fragments) =>
    JavaFragmentFactory.addEndStatementsInLambdaBlock(fragments, lambdaStart),
  );
  expectSequence(lambda, [
    ["SpacerFragment", 0, 0, MAX, 15, "End statements in lambda block spacer"],
    ["EndBlockFragment", 0, 1, 2, 15, "End statements in lambda block spacer"],
  ]);
  assert.strictEqual(lambdaStart.getEndArrayInitializerBlockFragment(), lambda.get(1));

  const singleStart = new StartSingleStatementBlockFragment(0, 1, 2, 0, "single");
  const single = collect((fragments) =>
    JavaFragmentFactory.addEndSingleStatementBlock(fragments, singleStart),
  );
  expectSequence(single, [
    ["SpacerFragment", 0, 0, MAX, 19, "End single statement block spacer"],
    ["EndSingleStatementBlockFragment", 0, 0, 1, 6, "End single statement block"],
  ]);
  assert.strictEqual(singleStart.getEndSingleStatementBlockFragment(), single.get(1));
  assert.strictEqual(
    (single.get(1) as EndSingleStatementBlockFragment).getStartSingleStatementBlockFragment(),
    singleStart,
  );
});

test("factory start helpers return the exact inserted start or shared group", () => {
  const starts: ReadonlyArray<readonly [
    string,
    (fragments: DefaultList<Fragment>) => Fragment,
    readonly Descriptor[],
  ]> = [
    ["array", JavaFragmentFactory.addStartArrayInitializerBlock, [
      ["StartBlockFragment", 0, 0, MAX, 20, "Start array initializer block"],
    ]],
    ["singleMethod", JavaFragmentFactory.addStartSingleStatementMethodBody, [
      ["StartBodyFragment", 0, 1, 2, 9, "Start single statement method body"],
    ]],
    ["method", JavaFragmentFactory.addStartMethodBody, [
      ["StartBodyFragment", 0, 1, 2, 9, "Start method body"],
    ]],
    ["initializer", JavaFragmentFactory.addStartInstanceInitializerBlock, [
      ["StartBlockFragment", 0, 1, 2, 9, "Start anonymous method body"],
    ]],
    ["type", JavaFragmentFactory.addStartTypeBody, [
      ["StartBodyFragment", 0, 1, 2, 4, "Start type body"],
      ["SpacerFragment", 0, 0, MAX, 13, "Start type body spacer"],
    ]],
    ["singleBlock", JavaFragmentFactory.addStartSingleStatementBlock, [
      ["StartSingleStatementBlockFragment", 0, 1, 2, 18, "Start single statement block"],
      ["SpacerFragment", 0, 0, MAX, 23, "Start single statement block spacer"],
    ]],
    ["lambda", JavaFragmentFactory.addStartStatementsInLambdaBlock, [
      ["StartBlockFragment", 0, 1, 2, 14, "Start statements in lambda block"],
      ["SpacerFragment", 0, 0, MAX, 14, "Start statements in lambda block spacer"],
    ]],
  ];

  for (const [name, action, expected] of starts) {
    const fragments = new DefaultList<Fragment>();
    const returned = action(fragments);
    expectSequence(fragments, expected);
    assert.strictEqual(returned, fragments.get(0), name);
  }

  const groupCases: ReadonlyArray<readonly [
    string,
    (fragments: DefaultList<Fragment>) => StartStatementsBlockFragmentGroup,
    readonly Descriptor[],
  ]> = [
    ["statements", JavaFragmentFactory.addStartStatementsBlock, [
      ["StartStatementsBlockFragment", 0, 1, 2, 14, "Start statements block"],
      ["SpacerFragment", 0, 0, MAX, 19, "Start statements block spacer"],
    ]],
    ["doWhile", JavaFragmentFactory.addStartStatementsDoWhileBlock, [
      ["StartStatementsDoWhileBlockFragment", 0, 1, 2, 14, "Start statements do-while block"],
      ["SpacerFragment", 0, 0, MAX, 14, "Start statements do-while block spacer"],
    ]],
    ["try", JavaFragmentFactory.addStartStatementsTryBlock, [
      ["StartStatementsTryBlockFragment", 0, 1, 2, 14, "Start statements try block"],
      ["SpacerFragment", 0, 0, MAX, 14, "Start statements try block spacer"],
    ]],
  ];

  for (const [name, action, expected] of groupCases) {
    const fragments = new DefaultList<Fragment>();
    const group = action(fragments);
    expectSequence(fragments, expected);
    assert.strictEqual(
      (fragments.get(0) as StartStatementsBlockFragment).getGroup(),
      group,
      name,
    );
  }
});

test("statement-block group overloads preserve group identity and constructor order", () => {
  const fragments = new DefaultList<Fragment>();
  const group = JavaFragmentFactory.addStartStatementsBlock(fragments);
  const root = fragments.get(0) as StartStatementsBlockFragment;

  JavaFragmentFactory.addStartStatementsBlock(fragments, group);
  JavaFragmentFactory.addEndStatementsBlock(fragments, group);

  expectSequence(fragments, [
    ["StartStatementsBlockFragment", 0, 1, 2, 14, "Start statements block"],
    ["SpacerFragment", 0, 0, MAX, 19, "Start statements block spacer"],
    ["SpacerFragment", 0, 0, MAX, 23, "Start statements block pre spacer"],
    ["StartStatementsBlockFragment", 0, 1, 2, 14, "Start statements block"],
    ["SpacerFragment", 0, 0, MAX, 19, "Start statements block post spacer"],
    ["SpacerFragment", 0, 0, MAX, 19, "End statement block spacer"],
    ["EndStatementsBlockFragment", 0, 1, 2, 15, "End statement block"],
  ]);
  assert.strictEqual(root.getGroup(), group);
  assert.strictEqual(
    (fragments.get(3) as StartStatementsBlockFragment).getGroup(),
    group,
  );
  assert.strictEqual((fragments.get(6) as EndStatementsBlockFragment).getGroup(), group);
});

test("newImportsFragment returns a fresh zero-weight fragment", () => {
  const first = JavaFragmentFactory.newImportsFragment();
  const second = JavaFragmentFactory.newImportsFragment();

  assert.ok(first instanceof ImportsFragment);
  assert.notStrictEqual(first, second);
  assert.deepEqual(descriptor(first), ["ImportsFragment", 0, -1, -1, 0, "Imports"]);
});

test("factory preserves Java construction and mutation timing on failures", () => {
  const block = new StartBlockFragment(0, 0, 2, 0, "block");
  assert.throws(
    () => JavaFragmentFactory.addEndArrayInitializer(
      null as unknown as DefaultList<Fragment>,
      block,
    ),
    TypeError,
  );
  assert.ok(block.getEndArrayInitializerBlockFragment() instanceof EndBlockFragment);

  const noStart = new DefaultList<Fragment>();
  assert.throws(
    () => JavaFragmentFactory.addEndArrayInitializer(
      noStart,
      null as unknown as StartBlockFragment,
    ),
    TypeError,
  );
  assert.equal(noStart.size(), 0);

  const single = new DefaultList<Fragment>();
  assert.throws(
    () => JavaFragmentFactory.addEndSingleStatementBlock(
      single,
      null as unknown as StartSingleStatementBlockFragment,
    ),
    TypeError,
  );
  assert.equal(single.size(), 1);
  assert.deepEqual(descriptor(single.get(0)), [
    "SpacerFragment", 0, 0, MAX, 19, "End single statement block spacer",
  ]);

  const grouped = new DefaultList<Fragment>();
  assert.throws(
    () => JavaFragmentFactory.addStartStatementsBlock(
      grouped,
      null as unknown as StartStatementsBlockFragmentGroup,
    ),
    TypeError,
  );
  assert.equal(grouped.size(), 1);
  assert.deepEqual(descriptor(grouped.get(0)), [
    "SpacerFragment", 0, 0, MAX, 23, "Start statements block pre spacer",
  ]);
});
