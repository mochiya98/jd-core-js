/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { JavaFragment } from "./JavaFragment.ts";

export interface JavaFragmentVisitor<
  EndBodyFragmentValue extends JavaFragment = JavaFragment,
  EndBlockInParameterFragmentValue extends JavaFragment = JavaFragment,
  EndBlockFragmentValue extends JavaFragment = JavaFragment,
  EndBodyInParameterFragmentValue extends JavaFragment = JavaFragment,
  EndMovableJavaBlockFragmentValue extends JavaFragment = JavaFragment,
  EndSingleStatementBlockFragmentValue extends JavaFragment = JavaFragment,
  EndStatementsBlockFragmentValue extends JavaFragment = JavaFragment,
  ImportsFragmentValue extends JavaFragment = JavaFragment,
  LineNumberTokensFragmentValue extends JavaFragment = JavaFragment,
  SpacerBetweenMembersFragmentValue extends JavaFragment = JavaFragment,
  SpacerFragmentValue extends JavaFragment = JavaFragment,
  SpaceSpacerFragmentValue extends JavaFragment = JavaFragment,
  StartBlockFragmentValue extends JavaFragment = JavaFragment,
  StartBodyFragmentValue extends JavaFragment = JavaFragment,
  StartMovableJavaBlockFragmentValue extends JavaFragment = JavaFragment,
  StartSingleStatementBlockFragmentValue extends JavaFragment = JavaFragment,
  StartStatementsBlockFragmentValue extends JavaFragment = JavaFragment,
  StartStatementsDoWhileBlockFragmentValue extends JavaFragment = JavaFragment,
  StartStatementsInfiniteForBlockFragmentValue extends JavaFragment = JavaFragment,
  StartStatementsInfiniteWhileBlockFragmentValue extends JavaFragment = JavaFragment,
  StartStatementsTryBlockFragmentValue extends JavaFragment = JavaFragment,
  TokensFragmentValue extends JavaFragment = JavaFragment,
> {
  visitEndBodyFragment(fragment: EndBodyFragmentValue): void;
  visitEndBlockInParameterFragment(
    fragment: EndBlockInParameterFragmentValue,
  ): void;
  visitEndBlockFragment(fragment: EndBlockFragmentValue): void;
  visitEndBodyInParameterFragment(
    fragment: EndBodyInParameterFragmentValue,
  ): void;
  visitEndMovableJavaBlockFragment(
    fragment: EndMovableJavaBlockFragmentValue,
  ): void;
  visitEndSingleStatementBlockFragment(
    fragment: EndSingleStatementBlockFragmentValue,
  ): void;
  visitEndStatementsBlockFragment(
    fragment: EndStatementsBlockFragmentValue,
  ): void;
  visitImportsFragment(fragment: ImportsFragmentValue): void;
  visitLineNumberTokensFragment(fragment: LineNumberTokensFragmentValue): void;
  visitSpacerBetweenMembersFragment(
    fragment: SpacerBetweenMembersFragmentValue,
  ): void;
  visitSpacerFragment(fragment: SpacerFragmentValue): void;
  visitSpaceSpacerFragment(fragment: SpaceSpacerFragmentValue): void;
  visitStartBlockFragment(fragment: StartBlockFragmentValue): void;
  visitStartBodyFragment(fragment: StartBodyFragmentValue): void;
  visitStartMovableJavaBlockFragment(
    fragment: StartMovableJavaBlockFragmentValue,
  ): void;
  visitStartSingleStatementBlockFragment(
    fragment: StartSingleStatementBlockFragmentValue,
  ): void;
  visitStartStatementsBlockFragment(
    fragment: StartStatementsBlockFragmentValue,
  ): void;
  visitStartStatementsDoWhileBlockFragment(
    fragment: StartStatementsDoWhileBlockFragmentValue,
  ): void;
  visitStartStatementsInfiniteForBlockFragment(
    fragment: StartStatementsInfiniteForBlockFragmentValue,
  ): void;
  visitStartStatementsInfiniteWhileBlockFragment(
    fragment: StartStatementsInfiniteWhileBlockFragmentValue,
  ): void;
  visitStartStatementsTryBlockFragment(
    fragment: StartStatementsTryBlockFragmentValue,
  ): void;
  visitTokensFragment(fragment: TokensFragmentValue): void;
}
