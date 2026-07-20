/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Fragment } from "../../../../model/fragment/Fragment.ts";
import { EndBlockFragment } from "../../../../model/javafragment/EndBlockFragment.ts";
import { EndBlockInParameterFragment } from "../../../../model/javafragment/EndBlockInParameterFragment.ts";
import { EndBodyFragment } from "../../../../model/javafragment/EndBodyFragment.ts";
import { EndBodyInParameterFragment } from "../../../../model/javafragment/EndBodyInParameterFragment.ts";
import { EndSingleStatementBlockFragment } from "../../../../model/javafragment/EndSingleStatementBlockFragment.ts";
import { EndStatementsBlockFragment } from "../../../../model/javafragment/EndStatementsBlockFragment.ts";
import { ImportsFragment } from "../../../../model/javafragment/ImportsFragment.ts";
import { SpaceSpacerFragment } from "../../../../model/javafragment/SpaceSpacerFragment.ts";
import { SpacerBetweenMembersFragment } from "../../../../model/javafragment/SpacerBetweenMembersFragment.ts";
import { SpacerFragment } from "../../../../model/javafragment/SpacerFragment.ts";
import { StartBlockFragment } from "../../../../model/javafragment/StartBlockFragment.ts";
import { StartBodyFragment } from "../../../../model/javafragment/StartBodyFragment.ts";
import { StartSingleStatementBlockFragment } from "../../../../model/javafragment/StartSingleStatementBlockFragment.ts";
import {
  StartStatementsBlockFragment,
  type StartStatementsBlockFragmentGroup,
} from "../../../../model/javafragment/StartStatementsBlockFragment.ts";
import { StartStatementsDoWhileBlockFragment } from "../../../../model/javafragment/StartStatementsDoWhileBlockFragment.ts";
import { StartStatementsTryBlockFragment } from "../../../../model/javafragment/StartStatementsTryBlockFragment.ts";
import { TokensFragment } from "../../../../model/javafragment/TokensFragment.ts";
import type { DefaultList } from "../../../../util/DefaultList.ts";

const INTEGER_MAX_VALUE = 2_147_483_647;

export class JavaFragmentFactory {
  public static addSpacerAfterPackage(
    fragments: DefaultList<Fragment>,
  ): void {
    const first = new SpacerFragment(
      0,
      1,
      1,
      0,
      "Spacer after package",
    );
    fragments.add(first);
    const second = new SpacerFragment(
      0,
      1,
      1,
      1,
      "Second spacer after package",
    );
    fragments.add(second);
  }

  public static addSpacerAfterImports(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpacerFragment(
      0,
      1,
      1,
      1,
      "Spacer after imports",
    );
    fragments.add(fragment);
  }

  public static addSpacerBeforeMainDeclaration(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      5,
      "Spacer before main declaration",
    );
    fragments.add(fragment);
  }

  public static addEndArrayInitializerInParameter(
    fragments: DefaultList<Fragment>,
    start: StartBlockFragment,
  ): void {
    const end = new EndBlockInParameterFragment(
      0,
      0,
      1,
      20,
      "End array initializer",
      start,
    );
    fragments.add(end);
    const spacer = new SpaceSpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      21,
      "End array initializer spacer in parameter",
    );
    fragments.add(spacer);
  }

  public static addEndArrayInitializer(
    fragments: DefaultList<Fragment>,
    start: StartBlockFragment,
  ): void {
    const fragment = new EndBlockFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      20,
      "End array initializer",
      start,
    );
    fragments.add(fragment);
  }

  public static addEndSingleStatementMethodBody(
    fragments: DefaultList<Fragment>,
    start: StartBodyFragment,
  ): void {
    const fragment = new EndBodyFragment(
      0,
      1,
      1,
      8,
      "End single statement method body",
      start,
    );
    fragments.add(fragment);
  }

  public static addEndMethodBody(
    fragments: DefaultList<Fragment>,
    start: StartBodyFragment,
  ): void {
    const fragment = new EndBodyFragment(
      0,
      1,
      1,
      8,
      "End method body",
      start,
    );
    fragments.add(fragment);
  }

  public static addEndInstanceInitializerBlock(
    fragments: DefaultList<Fragment>,
    start: StartBlockFragment,
  ): void {
    const fragment = new EndBlockFragment(
      0,
      1,
      1,
      8,
      "End anonymous method body",
      start,
    );
    fragments.add(fragment);
  }

  public static addEndTypeBody(
    fragments: DefaultList<Fragment>,
    start: StartBodyFragment,
  ): void {
    const fragment = new EndBodyFragment(
      0,
      1,
      1,
      3,
      "End type body",
      start,
    );
    fragments.add(fragment);
  }

  public static addEndSubTypeBodyInParameter(
    fragments: DefaultList<Fragment>,
    start: StartBodyFragment,
  ): void {
    const end = new EndBodyInParameterFragment(
      0,
      1,
      1,
      10,
      "End sub type body in parameter",
      start,
    );
    fragments.add(end);
    const spacer = new SpaceSpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      13,
      "End sub type body spacer in parameter",
    );
    fragments.add(spacer);
  }

  public static addEndSubTypeBody(
    fragments: DefaultList<Fragment>,
    start: StartBodyFragment,
  ): void {
    const fragment = new EndBodyFragment(
      0,
      1,
      1,
      10,
      "End sub type body",
      start,
    );
    fragments.add(fragment);
  }

  public static addEndSingleStatementBlock(
    fragments: DefaultList<Fragment>,
    start: StartSingleStatementBlockFragment,
  ): void {
    const spacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      19,
      "End single statement block spacer",
    );
    fragments.add(spacer);
    // Intentionally preserve the active upstream bounds rather than the
    // commented-out alternative: (0, 1, 2, 15).
    const end = new EndSingleStatementBlockFragment(
      0,
      0,
      1,
      6,
      "End single statement block",
      start,
    );
    fragments.add(end);
  }

  public static addEndStatementsBlock(
    fragments: DefaultList<Fragment>,
    group: StartStatementsBlockFragmentGroup,
  ): void {
    const spacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      19,
      "End statement block spacer",
    );
    fragments.add(spacer);
    const end = new EndStatementsBlockFragment(
      0,
      1,
      2,
      15,
      "End statement block",
      group,
    );
    fragments.add(end);
  }

  public static addSpacerAfterEndStatementsBlock(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      11,
      "Spacer after end statement block",
    );
    fragments.add(fragment);
  }

  public static addEndStatementsInLambdaBlockInParameter(
    fragments: DefaultList<Fragment>,
    start: StartBlockFragment,
  ): void {
    const end = new EndBlockInParameterFragment(
      0,
      1,
      2,
      15,
      "End statements in lambda block spacer in parameter",
      start,
    );
    fragments.add(end);
    const spacer = new SpaceSpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      15,
      "End statements in lambda block spacer in parameter",
    );
    fragments.add(spacer);
  }

  public static addEndStatementsInLambdaBlock(
    fragments: DefaultList<Fragment>,
    start: StartBlockFragment,
  ): void {
    const spacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      15,
      "End statements in lambda block spacer",
    );
    fragments.add(spacer);
    const end = new EndBlockFragment(
      0,
      1,
      2,
      15,
      "End statements in lambda block spacer",
      start,
    );
    fragments.add(end);
  }

  public static addSpacerAfterMemberAnnotations(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpaceSpacerFragment(
      0,
      1,
      1,
      10,
      "Spacer after member annotations",
    );
    fragments.add(fragment);
  }

  public static addSpacerAfterSwitchLabel(
    fragments: DefaultList<Fragment>,
  ): void {
    fragments.add(TokensFragment.START_DECLARATION_OR_STATEMENT_BLOCK);
    const spacer = new SpaceSpacerFragment(
      0,
      1,
      1,
      16,
      "Spacer after switch label",
    );
    fragments.add(spacer);
  }

  public static addSpacerBetweenSwitchLabels(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpaceSpacerFragment(
      0,
      1,
      1,
      16,
      "Spacer between switch label",
    );
    fragments.add(fragment);
  }

  public static addSpacerBeforeExtends(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpaceSpacerFragment(
      0,
      0,
      1,
      2,
      "Spacer before extends",
    );
    fragments.add(fragment);
  }

  public static addSpacerBeforeImplements(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpaceSpacerFragment(
      0,
      0,
      1,
      2,
      "Spacer before implements",
    );
    fragments.add(fragment);
  }

  public static addSpacerBetweenEnumValues(
    fragments: DefaultList<Fragment>,
    preferredLineCount: number,
  ): void {
    fragments.add(TokensFragment.COMMA);
    const first = new SpaceSpacerFragment(
      0,
      preferredLineCount,
      1,
      10,
      "Spacer between enum values",
    );
    fragments.add(first);
    const second = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      24,
      "Second spacer between enum values",
    );
    fragments.add(second);
  }

  public static addSpacerBetweenFieldDeclarators(
    fragments: DefaultList<Fragment>,
  ): void {
    fragments.add(TokensFragment.COMMA);
    const spacer = new SpacerFragment(
      0,
      0,
      1,
      10,
      "Spacer between field declarators",
    );
    fragments.add(spacer);
  }

  public static addSpacerBetweenMemberAnnotations(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpaceSpacerFragment(
      0,
      1,
      1,
      10,
      "Spacer between member annotations",
    );
    fragments.add(fragment);
  }

  public static addSpacerBetweenMembers(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpacerBetweenMembersFragment(
      0,
      2,
      INTEGER_MAX_VALUE,
      7,
      "Spacer between members",
    );
    fragments.add(fragment);
  }

  public static addSpacerBetweenStatements(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpaceSpacerFragment(
      0,
      1,
      INTEGER_MAX_VALUE,
      12,
      "Spacer between statements",
    );
    fragments.add(fragment);
  }

  public static addSpacerBetweenSwitchLabelBlock(
    fragments: DefaultList<Fragment>,
  ): void {
    const first = new SpacerFragment(
      0,
      1,
      1,
      17,
      "Spacer between switch label block",
    );
    fragments.add(first);
    const second = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      11,
      "Spacer between switch label block 2",
    );
    fragments.add(second);
  }

  public static addSpacerAfterSwitchBlock(
    fragments: DefaultList<Fragment>,
  ): void {
    fragments.add(TokensFragment.END_DECLARATION_OR_STATEMENT_BLOCK);
  }

  public static addStartArrayInitializerBlock(
    fragments: DefaultList<Fragment>,
  ): StartBlockFragment {
    const fragment = new StartBlockFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      20,
      "Start array initializer block",
    );
    fragments.add(fragment);
    return fragment;
  }

  public static addSpacerBetweenArrayInitializerBlock(
    fragments: DefaultList<Fragment>,
  ): void {
    fragments.add(TokensFragment.COMMA);
    const spacer = new SpaceSpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      20,
      "Spacer between array initializer block",
    );
    fragments.add(spacer);
  }

  public static addNewLineBetweenArrayInitializerBlock(
    fragments: DefaultList<Fragment>,
  ): void {
    const fragment = new SpacerFragment(
      0,
      1,
      1,
      22,
      "New line between array initializer block",
    );
    fragments.add(fragment);
  }

  public static addStartSingleStatementMethodBody(
    fragments: DefaultList<Fragment>,
  ): StartBodyFragment {
    const fragment = new StartBodyFragment(
      0,
      1,
      2,
      9,
      "Start single statement method body",
    );
    fragments.add(fragment);
    return fragment;
  }

  public static addStartMethodBody(
    fragments: DefaultList<Fragment>,
  ): StartBodyFragment {
    const fragment = new StartBodyFragment(
      0,
      1,
      2,
      9,
      "Start method body",
    );
    fragments.add(fragment);
    return fragment;
  }

  public static addStartInstanceInitializerBlock(
    fragments: DefaultList<Fragment>,
  ): StartBlockFragment {
    const fragment = new StartBlockFragment(
      0,
      1,
      2,
      9,
      "Start anonymous method body",
    );
    fragments.add(fragment);
    return fragment;
  }

  public static addStartTypeBody(
    fragments: DefaultList<Fragment>,
  ): StartBodyFragment {
    const fragment = new StartBodyFragment(
      0,
      1,
      2,
      4,
      "Start type body",
    );
    fragments.add(fragment);
    const spacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      13,
      "Start type body spacer",
    );
    fragments.add(spacer);
    return fragment;
  }

  public static addStartSingleStatementBlock(
    fragments: DefaultList<Fragment>,
  ): StartSingleStatementBlockFragment {
    const fragment = new StartSingleStatementBlockFragment(
      0,
      1,
      2,
      18,
      "Start single statement block",
    );
    fragments.add(fragment);
    const spacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      23,
      "Start single statement block spacer",
    );
    fragments.add(spacer);
    return fragment;
  }

  public static addStartStatementsBlock(
    fragments: DefaultList<Fragment>,
  ): StartStatementsBlockFragmentGroup;
  public static addStartStatementsBlock(
    fragments: DefaultList<Fragment>,
    group: StartStatementsBlockFragmentGroup,
  ): void;
  public static addStartStatementsBlock(
    fragments: DefaultList<Fragment>,
    group?: StartStatementsBlockFragmentGroup,
  ): StartStatementsBlockFragmentGroup | void {
    if (arguments.length === 1) {
      const fragment = new StartStatementsBlockFragment(
        0,
        1,
        2,
        14,
        "Start statements block",
      );
      fragments.add(fragment);
      const spacer = new SpacerFragment(
        0,
        0,
        INTEGER_MAX_VALUE,
        19,
        "Start statements block spacer",
      );
      fragments.add(spacer);
      return fragment.getGroup();
    }

    const preSpacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      23,
      "Start statements block pre spacer",
    );
    fragments.add(preSpacer);
    const fragment = new StartStatementsBlockFragment(
      0,
      1,
      2,
      14,
      "Start statements block",
      group as StartStatementsBlockFragmentGroup,
    );
    fragments.add(fragment);
    const postSpacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      19,
      "Start statements block post spacer",
    );
    fragments.add(postSpacer);
  }

  public static addStartStatementsInLambdaBlock(
    fragments: DefaultList<Fragment>,
  ): StartBlockFragment {
    const fragment = new StartBlockFragment(
      0,
      1,
      2,
      14,
      "Start statements in lambda block",
    );
    fragments.add(fragment);
    const spacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      14,
      "Start statements in lambda block spacer",
    );
    fragments.add(spacer);
    return fragment;
  }

  public static addStartStatementsDoWhileBlock(
    fragments: DefaultList<Fragment>,
  ): StartStatementsBlockFragmentGroup {
    const fragment = new StartStatementsDoWhileBlockFragment(
      0,
      1,
      2,
      14,
      "Start statements do-while block",
    );
    fragments.add(fragment);
    const spacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      14,
      "Start statements do-while block spacer",
    );
    fragments.add(spacer);
    return fragment.getGroup();
  }

  public static addStartStatementsTryBlock(
    fragments: DefaultList<Fragment>,
  ): StartStatementsBlockFragmentGroup {
    const fragment = new StartStatementsTryBlockFragment(
      0,
      1,
      2,
      14,
      "Start statements try block",
    );
    fragments.add(fragment);
    const spacer = new SpacerFragment(
      0,
      0,
      INTEGER_MAX_VALUE,
      14,
      "Start statements try block spacer",
    );
    fragments.add(spacer);
    return fragment.getGroup();
  }

  public static newImportsFragment(): ImportsFragment {
    return new ImportsFragment(0);
  }
}
