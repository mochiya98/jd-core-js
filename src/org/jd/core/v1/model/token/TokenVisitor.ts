/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Token } from "./Token.ts";

export interface TokenVisitor<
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
> {
  visitBooleanConstantToken(token: BooleanConstantTokenValue): void;
  visitCharacterConstantToken(token: CharacterConstantTokenValue): void;
  visitDeclarationToken(token: DeclarationTokenValue): void;
  visitEndBlockToken(token: EndBlockTokenValue): void;
  visitEndMarkerToken(token: EndMarkerTokenValue): void;
  visitKeywordToken(token: KeywordTokenValue): void;
  visitLineNumberToken(token: LineNumberTokenValue): void;
  visitNewLineToken(token: NewLineTokenValue): void;
  visitNumericConstantToken(token: NumericConstantTokenValue): void;
  visitReferenceToken(token: ReferenceTokenValue): void;
  visitStartBlockToken(token: StartBlockTokenValue): void;
  visitStartMarkerToken(token: StartMarkerTokenValue): void;
  visitStringConstantToken(token: StringConstantTokenValue): void;
  visitTextToken(token: TextTokenValue): void;
}
