/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";
import type { TokenVisitor } from "./TokenVisitor.ts";

export abstract class AbstractNopTokenVisitor<
  BooleanConstantTokenValue extends Token = Token,
  CharacterConstantTokenValue extends Token = Token,
  DeclarationTokenValue extends Token = Token,
  EndBlockTokenValue extends Token = Token,
  EndMarkerTokenValue extends Token = Token,
  KeywordTokenValue extends Token = Token,
  LineNumberTokenValue extends Token = Token,
  NewLineTokenValue extends Token = Token,
  NumericConstantTokenValue extends Token = Token,
  ReferenceTokenValue extends Token = Token,
  StartBlockTokenValue extends Token = Token,
  StartMarkerTokenValue extends Token = Token,
  StringConstantTokenValue extends Token = Token,
  TextTokenValue extends Token = Token,
> implements
    TokenVisitor<
      BooleanConstantTokenValue,
      CharacterConstantTokenValue,
      DeclarationTokenValue,
      EndBlockTokenValue,
      EndMarkerTokenValue,
      KeywordTokenValue,
      LineNumberTokenValue,
      NewLineTokenValue,
      NumericConstantTokenValue,
      ReferenceTokenValue,
      StartBlockTokenValue,
      StartMarkerTokenValue,
      StringConstantTokenValue,
      TextTokenValue
    >
{
  public visitBooleanConstantToken(
    _token: BooleanConstantTokenValue,
  ): void {}

  public visitCharacterConstantToken(
    _token: CharacterConstantTokenValue,
  ): void {}

  public visitDeclarationToken(_token: DeclarationTokenValue): void {}

  public visitEndBlockToken(_token: EndBlockTokenValue): void {}

  public visitEndMarkerToken(_token: EndMarkerTokenValue): void {}

  public visitKeywordToken(_token: KeywordTokenValue): void {}

  public visitLineNumberToken(_token: LineNumberTokenValue): void {}

  public visitNewLineToken(_token: NewLineTokenValue): void {}

  public visitNumericConstantToken(_token: NumericConstantTokenValue): void {}

  public visitReferenceToken(_token: ReferenceTokenValue): void {}

  public visitStartBlockToken(_token: StartBlockTokenValue): void {}

  public visitStartMarkerToken(_token: StartMarkerTokenValue): void {}

  public visitStringConstantToken(_token: StringConstantTokenValue): void {}

  public visitTextToken(_token: TextTokenValue): void {}
}
