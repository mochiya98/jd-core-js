/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { UNKNOWN_LINE_NUMBER } from "../../../../api/printer/Printer.ts";
import type { EndBlockFragment } from "../../../../model/javafragment/EndBlockFragment.ts";
import type { EndBlockInParameterFragment } from "../../../../model/javafragment/EndBlockInParameterFragment.ts";
import type { EndBodyFragment } from "../../../../model/javafragment/EndBodyFragment.ts";
import type { EndBodyInParameterFragment } from "../../../../model/javafragment/EndBodyInParameterFragment.ts";
import type { EndMovableJavaBlockFragment } from "../../../../model/javafragment/EndMovableJavaBlockFragment.ts";
import type { EndSingleStatementBlockFragment } from "../../../../model/javafragment/EndSingleStatementBlockFragment.ts";
import type { EndStatementsBlockFragment } from "../../../../model/javafragment/EndStatementsBlockFragment.ts";
import type {
  ImportsFragment,
  ImportsFragmentImport,
} from "../../../../model/javafragment/ImportsFragment.ts";
import type { JavaFragmentVisitor } from "../../../../model/javafragment/JavaFragmentVisitor.ts";
import type { LineNumberTokensFragment } from "../../../../model/javafragment/LineNumberTokensFragment.ts";
import type { SpaceSpacerFragment } from "../../../../model/javafragment/SpaceSpacerFragment.ts";
import type { SpacerBetweenMembersFragment } from "../../../../model/javafragment/SpacerBetweenMembersFragment.ts";
import type { SpacerFragment } from "../../../../model/javafragment/SpacerFragment.ts";
import type { StartBlockFragment } from "../../../../model/javafragment/StartBlockFragment.ts";
import type { StartBodyFragment } from "../../../../model/javafragment/StartBodyFragment.ts";
import type { StartMovableJavaBlockFragment } from "../../../../model/javafragment/StartMovableJavaBlockFragment.ts";
import type { StartSingleStatementBlockFragment } from "../../../../model/javafragment/StartSingleStatementBlockFragment.ts";
import type { StartStatementsBlockFragment } from "../../../../model/javafragment/StartStatementsBlockFragment.ts";
import type { StartStatementsDoWhileBlockFragment } from "../../../../model/javafragment/StartStatementsDoWhileBlockFragment.ts";
import type { StartStatementsInfiniteForBlockFragment } from "../../../../model/javafragment/StartStatementsInfiniteForBlockFragment.ts";
import type { StartStatementsInfiniteWhileBlockFragment } from "../../../../model/javafragment/StartStatementsInfiniteWhileBlockFragment.ts";
import type { StartStatementsTryBlockFragment } from "../../../../model/javafragment/StartStatementsTryBlockFragment.ts";
import type { TokensFragment } from "../../../../model/javafragment/TokensFragment.ts";
import { AbstractNopTokenVisitor } from "../../../../model/token/AbstractNopTokenVisitor.ts";
import type { BooleanConstantToken } from "../../../../model/token/BooleanConstantToken.ts";
import type { CharacterConstantToken } from "../../../../model/token/CharacterConstantToken.ts";
import type { DeclarationToken } from "../../../../model/token/DeclarationToken.ts";
import { EndBlockToken } from "../../../../model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../../../model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../../../model/token/KeywordToken.ts";
import type { LineNumberToken } from "../../../../model/token/LineNumberToken.ts";
import { NewLineToken } from "../../../../model/token/NewLineToken.ts";
import type { NumericConstantToken } from "../../../../model/token/NumericConstantToken.ts";
import { ReferenceToken } from "../../../../model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../../../model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../../../model/token/StartMarkerToken.ts";
import type { StringConstantToken } from "../../../../model/token/StringConstantToken.ts";
import { TextToken } from "../../../../model/token/TextToken.ts";
import type { Token } from "../../../../model/token/Token.ts";
import type { TokenVisitor } from "../../../../model/token/TokenVisitor.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function javaRequire<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

function javaStringCompareTo(left: string | null, right: string | null): number {
  const leftValue = javaRequire(left);
  const rightValue = javaRequire(right);
  const limit = Math.min(leftValue.length, rightValue.length);

  for (let index = 0; index < limit; index++) {
    const difference =
      leftValue.charCodeAt(index) - rightValue.charCodeAt(index);
    if (difference !== 0) {
      return difference;
    }
  }

  return (leftValue.length - rightValue.length) | 0;
}

function compareImportNames(
  left: ImportsFragmentImport,
  right: ImportsFragmentImport,
): number {
  return javaStringCompareTo(left.getQualifiedName(), right.getQualifiedName());
}

const DO = new KeywordToken("do");
const IMPORT = new KeywordToken("import");
const FOR = new KeywordToken("for");
const TRUE = new KeywordToken("true");
const TRY = new KeywordToken("try");
const WHILE = new KeywordToken("while");

const DO_TOKENS: readonly Token[] = [DO];
const EMPTY_FOR_TOKENS: readonly Token[] = [FOR, TextToken.INFINITE_FOR];
const EMPTY_WHILE_TOKENS: readonly Token[] = [
  WHILE,
  TextToken.SPACE,
  TextToken.LEFTROUNDBRACKET,
  TRUE,
  TextToken.RIGHTROUNDBRACKET,
];
const TRY_TOKENS: readonly Token[] = [TRY];

type ConcreteTokenVisitor = TokenVisitor<
  BooleanConstantToken,
  CharacterConstantToken,
  DeclarationToken,
  EndBlockToken,
  EndMarkerToken,
  KeywordToken,
  LineNumberToken,
  NewLineToken,
  NumericConstantToken,
  ReferenceToken,
  StartBlockToken,
  StartMarkerToken,
  StringConstantToken,
  TextToken
>;

type ConcreteJavaFragmentVisitor = JavaFragmentVisitor<
  EndBodyFragment,
  EndBlockInParameterFragment,
  EndBlockFragment,
  EndBodyInParameterFragment,
  EndMovableJavaBlockFragment,
  EndSingleStatementBlockFragment,
  EndStatementsBlockFragment,
  ImportsFragment,
  LineNumberTokensFragment,
  SpacerBetweenMembersFragment,
  SpacerFragment,
  SpaceSpacerFragment,
  StartBlockFragment,
  StartBodyFragment,
  StartMovableJavaBlockFragment,
  StartSingleStatementBlockFragment,
  StartStatementsBlockFragment,
  StartStatementsDoWhileBlockFragment,
  StartStatementsInfiniteForBlockFragment,
  StartStatementsInfiniteWhileBlockFragment,
  StartStatementsTryBlockFragment,
  TokensFragment
>;

class KnownLineNumberTokenVisitor extends AbstractNopTokenVisitor<
  BooleanConstantToken,
  CharacterConstantToken,
  DeclarationToken,
  EndBlockToken,
  EndMarkerToken,
  KeywordToken,
  LineNumberToken,
  NewLineToken,
  NumericConstantToken,
  ReferenceToken,
  StartBlockToken,
  StartMarkerToken,
  StringConstantToken,
  TextToken
> {
  public currentLineNumber = UNKNOWN_LINE_NUMBER;

  private readonly owner: TokenizeJavaFragmentVisitor;

  public constructor(owner: TokenizeJavaFragmentVisitor) {
    super();
    this.owner = owner;
  }

  public reset(firstLineNumber: number): void {
    this.currentLineNumber = firstLineNumber | 0;
  }

  public override visitEndBlockToken(token: EndBlockToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitLineNumberToken(token: LineNumberToken): void {
    const lineNumber = token.getLineNumber();

    if (lineNumber !== UNKNOWN_LINE_NUMBER) {
      if (this.currentLineNumber !== UNKNOWN_LINE_NUMBER) {
        const delta = (lineNumber - this.currentLineNumber) | 0;

        switch (delta) {
          case 0:
            break;
          case 1:
            this.owner.getTokens().add(NewLineToken.NEWLINE_1);
            break;
          case 2:
            this.owner.getTokens().add(NewLineToken.NEWLINE_2);
            break;
          default:
            this.owner.getTokens().add(new NewLineToken(delta));
            break;
        }
      }

      this.currentLineNumber = token.getLineNumber();
      this.owner.getTokens().add(token);
    }
  }

  public override visitStartBlockToken(token: StartBlockToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitBooleanConstantToken(token: BooleanConstantToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitCharacterConstantToken(
    token: CharacterConstantToken,
  ): void {
    this.owner.getTokens().add(token);
  }

  public override visitDeclarationToken(token: DeclarationToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitEndMarkerToken(token: EndMarkerToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitKeywordToken(token: KeywordToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitNumericConstantToken(token: NumericConstantToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitReferenceToken(token: ReferenceToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitStartMarkerToken(token: StartMarkerToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitStringConstantToken(token: StringConstantToken): void {
    this.owner.getTokens().add(token);
  }

  public override visitTextToken(token: TextToken): void {
    this.owner.getTokens().add(token);
  }
}

class UnknownLineNumberTokenVisitor implements ConcreteTokenVisitor {
  private readonly owner: TokenizeJavaFragmentVisitor;

  public constructor(owner: TokenizeJavaFragmentVisitor) {
    this.owner = owner;
  }

  public visitEndBlockToken(token: EndBlockToken): void {
    this.owner.getTokens().add(token);
  }

  public visitLineNumberToken(_token: LineNumberToken): void {}

  public visitStartBlockToken(token: StartBlockToken): void {
    this.owner.getTokens().add(token);
  }

  public visitBooleanConstantToken(token: BooleanConstantToken): void {
    this.owner.getTokens().add(token);
  }

  public visitCharacterConstantToken(token: CharacterConstantToken): void {
    this.owner.getTokens().add(token);
  }

  public visitDeclarationToken(token: DeclarationToken): void {
    this.owner.getTokens().add(token);
  }

  public visitEndMarkerToken(token: EndMarkerToken): void {
    this.owner.getTokens().add(token);
  }

  public visitKeywordToken(token: KeywordToken): void {
    this.owner.getTokens().add(token);
  }

  public visitNewLineToken(token: NewLineToken): void {
    this.owner.getTokens().add(token);
  }

  public visitNumericConstantToken(token: NumericConstantToken): void {
    this.owner.getTokens().add(token);
  }

  public visitReferenceToken(token: ReferenceToken): void {
    this.owner.getTokens().add(token);
  }

  public visitStartMarkerToken(token: StartMarkerToken): void {
    this.owner.getTokens().add(token);
  }

  public visitStringConstantToken(token: StringConstantToken): void {
    this.owner.getTokens().add(token);
  }

  public visitTextToken(token: TextToken): void {
    this.owner.getTokens().add(token);
  }
}

export class TokenizeJavaFragmentVisitor implements ConcreteJavaFragmentVisitor {
  protected knownLineNumberTokenVisitor = new KnownLineNumberTokenVisitor(this);
  protected unknownLineNumberTokenVisitor =
    new UnknownLineNumberTokenVisitor(this);
  protected tokens: DefaultList<Token>;

  public constructor(initialCapacity: number) {
    this.tokens = new DefaultList<Token>(initialCapacity | 0);
  }

  public getTokens(): DefaultList<Token> {
    return this.tokens;
  }

  public visitLineNumberTokensFragment(
    fragment: LineNumberTokensFragment,
  ): void {
    this.knownLineNumberTokenVisitor.reset(fragment.getFirstLineNumber());

    for (const token of fragment.getTokens()) {
      javaRequire(token).accept(this.knownLineNumberTokenVisitor);
    }
  }

  public visitTokensFragment(fragment: TokensFragment): void {
    for (const token of fragment.getTokens()) {
      javaRequire(token).accept(this.unknownLineNumberTokenVisitor);
    }
  }

  public visitEndBodyFragment(fragment: EndBodyFragment): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(TextToken.SPACE);
        this.tokens.add(EndBlockToken.END_BLOCK);
        break;
      case 1:
        if (
          javaRequire(nonNullFragment.getStartBodyFragment()).getLineCount() ===
          0
        ) {
          this.tokens.add(TextToken.SPACE);
          this.tokens.add(EndBlockToken.END_BLOCK);
          this.tokens.add(NewLineToken.NEWLINE_1);
        } else {
          this.tokens.add(NewLineToken.NEWLINE_1);
          this.tokens.add(EndBlockToken.END_BLOCK);
        }
        break;
      case 2:
        this.tokens.add(NewLineToken.NEWLINE_1);
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
      default:
        this.tokens.add(
          new NewLineToken((nonNullFragment.getLineCount() - 1) | 0),
        );
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
    }
  }

  public visitEndBlockInParameterFragment(
    fragment: EndBlockInParameterFragment,
  ): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(TextToken.SPACE);
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(TextToken.COMMA);
        break;
      case 1:
        this.tokens.add(NewLineToken.NEWLINE_1);
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(TextToken.COMMA);
        break;
      case 2:
        this.tokens.add(NewLineToken.NEWLINE_2);
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(TextToken.COMMA);
        break;
      default:
        this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(TextToken.COMMA);
        break;
    }
  }

  public visitEndBlockFragment(fragment: EndBlockFragment): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(TextToken.SPACE);
        this.tokens.add(EndBlockToken.END_BLOCK);
        break;
      case 1:
        this.tokens.add(NewLineToken.NEWLINE_1);
        this.tokens.add(EndBlockToken.END_BLOCK);
        break;
      case 2:
        this.tokens.add(NewLineToken.NEWLINE_2);
        this.tokens.add(EndBlockToken.END_BLOCK);
        break;
      default:
        this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
        this.tokens.add(EndBlockToken.END_BLOCK);
        break;
    }
  }

  public visitEndBodyInParameterFragment(
    fragment: EndBodyInParameterFragment,
  ): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(TextToken.SPACE);
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(TextToken.COMMA);
        break;
      case 1:
        this.tokens.add(NewLineToken.NEWLINE_1);
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(TextToken.COMMA);
        this.tokens.add(TextToken.SPACE);
        break;
      case 2:
        this.tokens.add(NewLineToken.NEWLINE_1);
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(TextToken.COMMA);
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
      default:
        this.tokens.add(
          new NewLineToken((nonNullFragment.getLineCount() - 1) | 0),
        );
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(TextToken.COMMA);
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
    }
  }

  public visitEndMovableJavaBlockFragment(
    _fragment: EndMovableJavaBlockFragment,
  ): void {}

  public visitEndSingleStatementBlockFragment(
    fragment: EndSingleStatementBlockFragment,
  ): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        switch (
          javaRequire(
            nonNullFragment.getStartSingleStatementBlockFragment(),
          ).getLineCount()
        ) {
          case 0:
          case 1:
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(
              EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
            );
            break;
          default:
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(EndBlockToken.END_BLOCK);
            this.tokens.add(TextToken.SPACE);
            break;
        }
        break;
      case 1:
        switch (
          javaRequire(
            nonNullFragment.getStartSingleStatementBlockFragment(),
          ).getLineCount()
        ) {
          case 0:
            this.tokens.add(
              EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
            );
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
          default:
            this.tokens.add(NewLineToken.NEWLINE_1);
            this.tokens.add(EndBlockToken.END_BLOCK);
            break;
        }
        break;
      case 2:
        switch (
          javaRequire(
            nonNullFragment.getStartSingleStatementBlockFragment(),
          ).getLineCount()
        ) {
          case 0:
            this.tokens.add(
              EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
            );
            this.tokens.add(NewLineToken.NEWLINE_2);
            break;
          default:
            this.tokens.add(NewLineToken.NEWLINE_1);
            this.tokens.add(EndBlockToken.END_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
        }
        break;
      default:
        switch (
          javaRequire(
            nonNullFragment.getStartSingleStatementBlockFragment(),
          ).getLineCount()
        ) {
          case 0:
            this.tokens.add(
              EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
            );
            this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
            break;
          default:
            this.tokens.add(NewLineToken.NEWLINE_1);
            this.tokens.add(EndBlockToken.END_BLOCK);
            this.tokens.add(
              new NewLineToken((nonNullFragment.getLineCount() - 1) | 0),
            );
            break;
        }
        break;
    }
  }

  public visitEndStatementsBlockFragment(
    fragment: EndStatementsBlockFragment,
  ): void {
    const nonNullFragment = javaRequire(fragment);
    const minimalLineCount = javaRequire(
      nonNullFragment.getGroup(),
    ).getMinimalLineCount();

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(TextToken.SPACE);
        this.tokens.add(EndBlockToken.END_BLOCK);
        this.tokens.add(TextToken.SPACE);
        break;
      case 1:
        if (minimalLineCount === 0) {
          this.tokens.add(TextToken.SPACE);
          this.tokens.add(EndBlockToken.END_BLOCK);
          this.tokens.add(NewLineToken.NEWLINE_1);
        } else {
          this.tokens.add(NewLineToken.NEWLINE_1);
          this.tokens.add(EndBlockToken.END_BLOCK);
          this.tokens.add(TextToken.SPACE);
        }
        break;
      case 2:
        switch (minimalLineCount) {
          case 0:
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(EndBlockToken.END_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_2);
            break;
          case 1:
            this.tokens.add(NewLineToken.NEWLINE_1);
            this.tokens.add(EndBlockToken.END_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
          default:
            this.tokens.add(
              new NewLineToken((nonNullFragment.getLineCount() - 1) | 0),
            );
            this.tokens.add(EndBlockToken.END_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
        }
        break;
      default:
        switch (minimalLineCount) {
          case 0:
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(EndBlockToken.END_BLOCK);
            this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
            break;
          case 1:
            this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
            this.tokens.add(EndBlockToken.END_BLOCK);
            break;
          default:
            this.tokens.add(
              new NewLineToken((nonNullFragment.getLineCount() - 1) | 0),
            );
            this.tokens.add(EndBlockToken.END_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
        }
        break;
    }
  }

  public visitImportsFragment(fragment: ImportsFragment): void {
    const imports = Array.from(javaRequire(fragment).getImports());
    imports.sort(compareImportNames);

    this.tokens.add(StartMarkerToken.IMPORT_STATEMENTS);

    for (const importValue of imports) {
      this.tokens.add(IMPORT);
      this.tokens.add(TextToken.SPACE);
      this.tokens.add(
        new ReferenceToken(
          ReferenceToken.TYPE,
          importValue.getInternalName(),
          importValue.getQualifiedName(),
          null,
          null,
        ),
      );
      this.tokens.add(TextToken.SEMICOLON);
      this.tokens.add(NewLineToken.NEWLINE_1);
    }

    this.tokens.add(EndMarkerToken.IMPORT_STATEMENTS);
  }

  public visitSpacerBetweenMembersFragment(
    fragment: SpacerBetweenMembersFragment,
  ): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(TextToken.SPACE);
        break;
      case 1:
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
      case 2:
        this.tokens.add(NewLineToken.NEWLINE_2);
        break;
      default:
        this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
        break;
    }
  }

  public visitSpacerFragment(fragment: SpacerFragment): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        break;
      case 1:
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
      case 2:
        this.tokens.add(NewLineToken.NEWLINE_2);
        break;
      default:
        this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
        break;
    }
  }

  public visitSpaceSpacerFragment(fragment: SpaceSpacerFragment): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(TextToken.SPACE);
        break;
      case 1:
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
      case 2:
        this.tokens.add(NewLineToken.NEWLINE_2);
        break;
      default:
        this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
        break;
    }
  }

  public visitStartBlockFragment(fragment: StartBlockFragment): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(TextToken.SPACE);
        break;
      case 1:
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
      case 2:
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(NewLineToken.NEWLINE_2);
        break;
      default:
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
        break;
    }
  }

  public visitStartBodyFragment(fragment: StartBodyFragment): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(TextToken.SPACE);
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(TextToken.SPACE);
        break;
      case 1:
        this.tokens.add(TextToken.SPACE);
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
      case 2:
        this.tokens.add(NewLineToken.NEWLINE_1);
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
      default:
        this.tokens.add(NewLineToken.NEWLINE_1);
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(
          new NewLineToken((nonNullFragment.getLineCount() - 1) | 0),
        );
        break;
    }
  }

  public visitStartMovableJavaBlockFragment(
    _fragment: StartMovableJavaBlockFragment,
  ): void {}

  public visitStartSingleStatementBlockFragment(
    fragment: StartSingleStatementBlockFragment,
  ): void {
    const nonNullFragment = javaRequire(fragment);

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(
          StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK,
        );
        this.tokens.add(TextToken.SPACE);
        break;
      case 1:
        switch (
          javaRequire(
            nonNullFragment.getEndSingleStatementBlockFragment(),
          ).getLineCount()
        ) {
          case 0:
            this.tokens.add(
              StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK,
            );
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
          default:
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
        }
        break;
      case 2:
        this.tokens.add(NewLineToken.NEWLINE_1);
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(NewLineToken.NEWLINE_1);
        break;
      default:
        this.tokens.add(NewLineToken.NEWLINE_1);
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(
          new NewLineToken((nonNullFragment.getLineCount() - 1) | 0),
        );
        break;
    }
  }

  public visitStartStatementsBlockFragment(
    fragment: StartStatementsBlockFragment,
  ): void {
    const nonNullFragment = javaRequire(fragment);
    const minimalLineCount = javaRequire(
      nonNullFragment.getGroup(),
    ).getMinimalLineCount();

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.add(TextToken.SPACE);
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(TextToken.SPACE);
        break;
      case 1:
        if (minimalLineCount === 0) {
          this.tokens.add(NewLineToken.NEWLINE_1);
          this.tokens.add(StartBlockToken.START_BLOCK);
          this.tokens.add(TextToken.SPACE);
        } else {
          this.tokens.add(TextToken.SPACE);
          this.tokens.add(StartBlockToken.START_BLOCK);
          this.tokens.add(NewLineToken.NEWLINE_1);
        }
        break;
      case 2:
        switch (minimalLineCount) {
          case 0:
            this.tokens.add(NewLineToken.NEWLINE_2);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(TextToken.SPACE);
            break;
          case 1:
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_2);
            break;
          default:
            this.tokens.add(NewLineToken.NEWLINE_1);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
        }
        break;
      default:
        switch (minimalLineCount) {
          case 0:
            this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(TextToken.SPACE);
            break;
          case 1:
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
            break;
          default:
            this.tokens.add(NewLineToken.NEWLINE_1);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(
              new NewLineToken((nonNullFragment.getLineCount() - 1) | 0),
            );
            break;
        }
        break;
    }
  }

  public visitStartStatementsDoWhileBlockFragment(
    fragment: StartStatementsDoWhileBlockFragment,
  ): void {
    this.visitStartStatementsBlockWithTokens(fragment, DO_TOKENS);
  }

  public visitStartStatementsInfiniteForBlockFragment(
    fragment: StartStatementsInfiniteForBlockFragment,
  ): void {
    this.visitStartStatementsBlockWithTokens(fragment, EMPTY_FOR_TOKENS);
  }

  public visitStartStatementsInfiniteWhileBlockFragment(
    fragment: StartStatementsInfiniteWhileBlockFragment,
  ): void {
    this.visitStartStatementsBlockWithTokens(fragment, EMPTY_WHILE_TOKENS);
  }

  public visitStartStatementsTryBlockFragment(
    fragment: StartStatementsTryBlockFragment,
  ): void {
    this.visitStartStatementsBlockWithTokens(fragment, TRY_TOKENS);
  }

  protected visitStartStatementsBlockWithTokens(
    fragment: StartStatementsBlockFragment,
    adds: readonly Token[],
  ): void {
    const nonNullFragment = javaRequire(fragment);
    const minimalLineCount = javaRequire(
      nonNullFragment.getGroup(),
    ).getMinimalLineCount();

    switch (nonNullFragment.getLineCount()) {
      case 0:
        this.tokens.addAll(adds);
        this.tokens.add(TextToken.SPACE);
        this.tokens.add(StartBlockToken.START_BLOCK);
        this.tokens.add(TextToken.SPACE);
        break;
      case 1:
        if (minimalLineCount === 0) {
          this.tokens.add(NewLineToken.NEWLINE_1);
          this.tokens.addAll(adds);
          this.tokens.add(TextToken.SPACE);
          this.tokens.add(StartBlockToken.START_BLOCK);
          this.tokens.add(TextToken.SPACE);
        } else {
          this.tokens.addAll(adds);
          this.tokens.add(TextToken.SPACE);
          this.tokens.add(StartBlockToken.START_BLOCK);
          this.tokens.add(NewLineToken.NEWLINE_1);
        }
        break;
      case 2:
        switch (minimalLineCount) {
          case 0:
            this.tokens.add(NewLineToken.NEWLINE_2);
            this.tokens.addAll(adds);
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(TextToken.SPACE);
            break;
          case 1:
            this.tokens.add(NewLineToken.NEWLINE_1);
            this.tokens.addAll(adds);
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
          default:
            this.tokens.addAll(adds);
            this.tokens.add(NewLineToken.NEWLINE_1);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(NewLineToken.NEWLINE_1);
            break;
        }
        break;
      default:
        switch (minimalLineCount) {
          case 0:
            this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
            this.tokens.addAll(adds);
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(TextToken.SPACE);
            break;
          case 1:
            this.tokens.addAll(adds);
            this.tokens.add(TextToken.SPACE);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(new NewLineToken(nonNullFragment.getLineCount()));
            break;
          default:
            this.tokens.addAll(adds);
            this.tokens.add(NewLineToken.NEWLINE_1);
            this.tokens.add(StartBlockToken.START_BLOCK);
            this.tokens.add(
              new NewLineToken((nonNullFragment.getLineCount() - 1) | 0),
            );
            break;
        }
        break;
    }
  }
}
