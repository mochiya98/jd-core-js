/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import type { EndBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBlockFragment.ts";
import type { EndBodyFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBodyFragment.ts";
import type { EndBodyInParameterFragment } from "../../src/org/jd/core/v1/model/javafragment/EndBodyInParameterFragment.ts";
import type { EndSingleStatementBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndSingleStatementBlockFragment.ts";
import type { EndStatementsBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/EndStatementsBlockFragment.ts";
import type { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import type { JavaFragment } from "../../src/org/jd/core/v1/model/javafragment/JavaFragment.ts";
import type { SpaceSpacerFragment } from "../../src/org/jd/core/v1/model/javafragment/SpaceSpacerFragment.ts";
import type { SpacerBetweenMembersFragment } from "../../src/org/jd/core/v1/model/javafragment/SpacerBetweenMembersFragment.ts";
import type { SpacerFragment } from "../../src/org/jd/core/v1/model/javafragment/SpacerFragment.ts";
import type { StartBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartBlockFragment.ts";
import type { StartBodyFragment } from "../../src/org/jd/core/v1/model/javafragment/StartBodyFragment.ts";
import type { StartSingleStatementBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartSingleStatementBlockFragment.ts";
import type { StartStatementsBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsBlockFragment.ts";
import type { StartStatementsDoWhileBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsDoWhileBlockFragment.ts";
import type { StartStatementsInfiniteForBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsInfiniteForBlockFragment.ts";
import type { StartStatementsInfiniteWhileBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsInfiniteWhileBlockFragment.ts";
import type { StartStatementsTryBlockFragment } from "../../src/org/jd/core/v1/model/javafragment/StartStatementsTryBlockFragment.ts";
import type { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import { JavaFragmentToTokenProcessor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/JavaFragmentToTokenProcessor.ts";
import { TokenizeJavaFragmentVisitor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/visitor/TokenizeJavaFragmentVisitor.ts";
import type { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class TokenizeJavaFragmentTestVisitor extends TokenizeJavaFragmentVisitor {
  protected static readonly SUFFIX = new TextToken("-->");

  protected size = 0;

  public override visitEndBlockFragment(fragment: EndBlockFragment): void {
    this.addPrefix(fragment);
    super.visitEndBlockFragment(fragment);
    this.addSuffix();
  }

  public override visitEndBodyInParameterFragment(
    fragment: EndBodyInParameterFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitEndBodyInParameterFragment(fragment);
    this.addSuffix();
  }

  public override visitSpaceSpacerFragment(fragment: SpaceSpacerFragment): void {
    this.addPrefix(fragment);
    super.visitSpaceSpacerFragment(fragment);
    this.addSuffix();
  }

  public override visitEndBodyFragment(fragment: EndBodyFragment): void {
    this.addPrefix(fragment);
    super.visitEndBodyFragment(fragment);
    this.addSuffix();
  }

  public override visitEndSingleStatementBlockFragment(
    fragment: EndSingleStatementBlockFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitEndSingleStatementBlockFragment(fragment);
    this.addSuffix();
  }

  public override visitEndStatementsBlockFragment(
    fragment: EndStatementsBlockFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitEndStatementsBlockFragment(fragment);
    this.addSuffix();
  }

  public override visitImportsFragment(fragment: ImportsFragment): void {
    this.addPrefix(fragment);
    super.visitImportsFragment(fragment);
    this.addSuffix();
  }

  public override visitSpacerBetweenMembersFragment(
    fragment: SpacerBetweenMembersFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitSpacerBetweenMembersFragment(fragment);
    this.addSuffix();
  }

  public override visitSpacerFragment(fragment: SpacerFragment): void {
    this.addPrefix(fragment);
    super.visitSpacerFragment(fragment);
    this.addSuffix();
  }

  public override visitStartBodyFragment(fragment: StartBodyFragment): void {
    this.addPrefix(fragment);
    super.visitStartBodyFragment(fragment);
    this.addSuffix();
  }

  public override visitStartSingleStatementBlockFragment(
    fragment: StartSingleStatementBlockFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitStartSingleStatementBlockFragment(fragment);
    this.addSuffix();
  }

  public override visitStartBlockFragment(fragment: StartBlockFragment): void {
    this.addPrefix(fragment);
    super.visitStartBlockFragment(fragment);
    this.addSuffix();
  }

  public override visitStartStatementsBlockFragment(
    fragment: StartStatementsBlockFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitStartStatementsBlockFragment(fragment);
    this.addSuffix();
  }

  public override visitStartStatementsDoWhileBlockFragment(
    fragment: StartStatementsDoWhileBlockFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitStartStatementsDoWhileBlockFragment(fragment);
    this.addSuffix();
  }

  public override visitStartStatementsInfiniteForBlockFragment(
    fragment: StartStatementsInfiniteForBlockFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitStartStatementsInfiniteForBlockFragment(fragment);
    this.addSuffix();
  }

  public override visitStartStatementsInfiniteWhileBlockFragment(
    fragment: StartStatementsInfiniteWhileBlockFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitStartStatementsInfiniteWhileBlockFragment(fragment);
    this.addSuffix();
  }

  public override visitStartStatementsTryBlockFragment(
    fragment: StartStatementsTryBlockFragment,
  ): void {
    this.addPrefix(fragment);
    super.visitStartStatementsTryBlockFragment(fragment);
    this.addSuffix();
  }

  protected addPrefix(fragment: FlexibleFragment): void {
    let prefix = `<-- ${fragment.getMinimalLineCount()},${fragment.getInitialLineCount()},${fragment.getMaximalLineCount()}:${fragment.getWeight()}`;
    const label = fragment.getLabel();

    if (label !== null) {
      prefix += ` '${label}'`;
    }

    this.tokens.add(new TextToken(`${prefix} `));
    this.size = this.tokens.size();
  }

  protected addSuffix(): void {
    if (this.size < this.tokens.size()) {
      this.tokens.add(TextToken.SPACE);
    }
    this.tokens.add(TokenizeJavaFragmentTestVisitor.SUFFIX);
  }
}

/** Test-only port of the upstream LayoutFragmentProcessorTest tokenizer. */
export class TestTokenizeJavaFragmentProcessor extends JavaFragmentToTokenProcessor {
  public override process(message: Message): void {
    const fragments = message.getBody<DefaultList<JavaFragment>>();
    if (fragments === null) {
      const error = new Error();
      error.name = "NullPointerException";
      throw error;
    }

    const visitor = new TokenizeJavaFragmentTestVisitor(
      Math.imul(fragments.size(), 3),
    );

    for (const fragment of fragments) {
      fragment.accept(visitor);
    }

    message.setBody(visitor.getTokens());
  }
}
