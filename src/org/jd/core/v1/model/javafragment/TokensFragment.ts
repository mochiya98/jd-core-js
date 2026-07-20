/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { FlexibleFragment } from "../fragment/FlexibleFragment.ts";
import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import { AbstractNopTokenVisitor } from "../token/AbstractNopTokenVisitor.ts";
import { EndBlockToken } from "../token/EndBlockToken.ts";
import { KeywordToken } from "../token/KeywordToken.ts";
import type { LineNumberToken } from "../token/LineNumberToken.ts";
import { StartBlockToken } from "../token/StartBlockToken.ts";
import { TextToken } from "../token/TextToken.ts";
import type { Token } from "../token/Token.ts";
import { DefaultList } from "../../util/DefaultList.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";

class LineCountVisitor extends AbstractNopTokenVisitor<
  Token,
  Token,
  Token,
  Token,
  Token,
  Token,
  LineNumberToken
> {
  public lineCount = 0;

  public override visitLineNumberToken(_token: LineNumberToken): void {
    this.lineCount = (this.lineCount + 1) | 0;
  }
}

const RETURN = new KeywordToken("return");

export class TokensFragment extends FlexibleFragment implements JavaFragment {
  public static readonly COMMA = new TokensFragment(TextToken.COMMA);
  public static readonly SEMICOLON = new TokensFragment(TextToken.SEMICOLON);
  public static readonly START_DECLARATION_OR_STATEMENT_BLOCK =
    new TokensFragment(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);
  public static readonly END_DECLARATION_OR_STATEMENT_BLOCK =
    new TokensFragment(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
  public static readonly END_DECLARATION_OR_STATEMENT_BLOCK_SEMICOLON =
    new TokensFragment(
      EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK,
      TextToken.SEMICOLON,
    );
  public static readonly RETURN_SEMICOLON = new TokensFragment(
    RETURN,
    TextToken.SEMICOLON,
  );

  protected tokens: DefaultList<Token>;

  public constructor(tokens: DefaultList<Token>);
  public constructor(...tokens: Token[]);
  public constructor(lineCount: number, tokens: DefaultList<Token>);
  public constructor(
    first?: DefaultList<Token> | Token | number | null,
    ...remaining: Array<Token | DefaultList<Token>>
  ) {
    let lineCount: number;
    let tokens: DefaultList<Token>;

    if (typeof first === "number" && remaining.length === 1) {
      lineCount = first;
      tokens = remaining[0] as DefaultList<Token>;
    } else if (
      arguments.length === 1 &&
      (first instanceof DefaultList || first === null || first === undefined)
    ) {
      tokens = first as DefaultList<Token>;
      lineCount = TokensFragment.getLineCount(tokens);
    } else {
      tokens = new DefaultList<Token>();
      if (arguments.length !== 0) {
        tokens.add(first as Token);
      }
      for (const token of remaining) {
        tokens.add(token as Token);
      }
      lineCount = TokensFragment.getLineCount(tokens);
    }

    super(lineCount, lineCount, lineCount, 0, "Tokens");
    this.tokens = tokens;
  }

  public getTokens(): DefaultList<Token> {
    return this.tokens;
  }

  protected static getLineCount(tokens: DefaultList<Token>): number {
    const visitor = new LineCountVisitor();

    for (const token of tokens) {
      token.accept(visitor);
    }

    return visitor.lineCount;
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitTokensFragment" in visitor) {
      visitor.visitTokensFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
