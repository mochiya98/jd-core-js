/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { UNKNOWN_LINE_NUMBER } from "../../api/printer/Printer.ts";
import { FixedFragment } from "../fragment/FixedFragment.ts";
import type { FragmentVisitor } from "../fragment/FragmentVisitor.ts";
import { AbstractNopTokenVisitor } from "../token/AbstractNopTokenVisitor.ts";
import type { LineNumberToken } from "../token/LineNumberToken.ts";
import type { NewLineToken } from "../token/NewLineToken.ts";
import type { Token } from "../token/Token.ts";
import { DefaultList } from "../../util/DefaultList.ts";
import type { JavaFragment } from "./JavaFragment.ts";
import type { JavaFragmentVisitor } from "./JavaFragmentVisitor.ts";

class SearchLineNumberVisitor extends AbstractNopTokenVisitor<
  Token,
  Token,
  Token,
  Token,
  Token,
  Token,
  LineNumberToken,
  NewLineToken
> {
  public lineNumber = UNKNOWN_LINE_NUMBER;
  public newLineCounter = 0;

  public reset(): void {
    this.lineNumber = UNKNOWN_LINE_NUMBER;
    this.newLineCounter = 0;
  }

  public override visitLineNumberToken(token: LineNumberToken): void {
    this.lineNumber = token.getLineNumber();
  }

  public override visitNewLineToken(_token: NewLineToken): void {
    this.newLineCounter = (this.newLineCounter + 1) | 0;
  }
}

export class LineNumberTokensFragment
  extends FixedFragment
  implements JavaFragment
{
  protected tokens: DefaultList<Token>;

  public constructor(tokens: DefaultList<Token>);
  public constructor(...tokens: Token[]);
  public constructor(
    first?: DefaultList<Token> | Token | null,
    ...remaining: Token[]
  ) {
    let tokens: DefaultList<Token>;

    if (
      arguments.length === 1 &&
      (first instanceof DefaultList || first === null || first === undefined)
    ) {
      tokens = first as DefaultList<Token>;
    } else {
      tokens = new DefaultList<Token>();
      if (arguments.length !== 0) {
        tokens.add(first as Token);
      }
      for (const token of remaining) {
        tokens.add(token);
      }
    }

    super(
      LineNumberTokensFragment.searchFirstLineNumber(tokens),
      LineNumberTokensFragment.searchLastLineNumber(tokens),
    );
    this.tokens = tokens;
  }

  public getTokens(): DefaultList<Token> {
    return this.tokens;
  }

  protected static searchFirstLineNumber(tokens: DefaultList<Token>): number {
    const visitor = new SearchLineNumberVisitor();

    for (const token of tokens) {
      token.accept(visitor);

      if (visitor.lineNumber !== UNKNOWN_LINE_NUMBER) {
        return (visitor.lineNumber - visitor.newLineCounter) | 0;
      }
    }

    return UNKNOWN_LINE_NUMBER;
  }

  protected static searchLastLineNumber(tokens: DefaultList<Token>): number {
    const visitor = new SearchLineNumberVisitor();
    let index = tokens.size();

    while (index-- > 0) {
      tokens.get(index).accept(visitor);

      if (visitor.lineNumber !== UNKNOWN_LINE_NUMBER) {
        return (visitor.lineNumber + visitor.newLineCounter) | 0;
      }
    }

    return UNKNOWN_LINE_NUMBER;
  }

  public override accept(visitor: FragmentVisitor): void;
  public override accept(visitor: JavaFragmentVisitor): void;
  public override accept(
    visitor: FragmentVisitor | JavaFragmentVisitor,
  ): void {
    if ("visitLineNumberTokensFragment" in visitor) {
      visitor.visitLineNumberTokensFragment(this);
    } else {
      super.accept(visitor);
    }
  }
}
