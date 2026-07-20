/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import {
  UNKNOWN_LINE_NUMBER as PRINTER_UNKNOWN_LINE_NUMBER,
  type Printer,
} from "../../../api/printer/Printer.ts";
import { AbstractNopTokenVisitor } from "../../../model/token/AbstractNopTokenVisitor.ts";
import type { BooleanConstantToken } from "../../../model/token/BooleanConstantToken.ts";
import type { CharacterConstantToken } from "../../../model/token/CharacterConstantToken.ts";
import type { DeclarationToken } from "../../../model/token/DeclarationToken.ts";
import { EndBlockToken } from "../../../model/token/EndBlockToken.ts";
import type { EndMarkerToken } from "../../../model/token/EndMarkerToken.ts";
import type { KeywordToken } from "../../../model/token/KeywordToken.ts";
import type { LineNumberToken } from "../../../model/token/LineNumberToken.ts";
import type { NewLineToken } from "../../../model/token/NewLineToken.ts";
import type { NumericConstantToken } from "../../../model/token/NumericConstantToken.ts";
import type { ReferenceToken } from "../../../model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../../model/token/StartBlockToken.ts";
import type { StartMarkerToken } from "../../../model/token/StartMarkerToken.ts";
import type { StringConstantToken } from "../../../model/token/StringConstantToken.ts";
import type { TextToken } from "../../../model/token/TextToken.ts";
import type { Token } from "../../../model/token/Token.ts";
import type { TokenVisitor } from "../../../model/token/TokenVisitor.ts";

interface JavaTokenList {
  get(index: number): unknown;
  size(): number;
}

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireValue<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function tokenValue(value: unknown): Token {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  if (
    (typeof value !== "object" && typeof value !== "function") ||
    typeof (value as Partial<Token>).accept !== "function"
  ) {
    throw javaError("ClassCastException");
  }

  return value as Token;
}

class SearchLineNumberVisitor extends AbstractNopTokenVisitor<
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
  public lineNumber = PRINTER_UNKNOWN_LINE_NUMBER;
  public newLineCounter = 0;

  public reset(): void {
    this.lineNumber = PrintTokenVisitor.UNKNOWN_LINE_NUMBER;
    this.newLineCounter = 0;
  }

  public override visitLineNumberToken(token: LineNumberToken): void {
    this.lineNumber = token.getLineNumber();
  }

  public override visitNewLineToken(_token: NewLineToken): void {
    this.newLineCounter = (this.newLineCounter + 1) | 0;
  }
}

/** Port of org.jd.core.v1.service.writer.visitor.PrintTokenVisitor. */
export class PrintTokenVisitor
  implements
    TokenVisitor<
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
    >
{
  public static UNKNOWN_LINE_NUMBER = PRINTER_UNKNOWN_LINE_NUMBER;

  protected searchLineNumberVisitor = new SearchLineNumberVisitor();

  protected printer!: Printer;
  protected tokens!: JavaTokenList;
  protected index = 0;
  protected newLineCount = 0;

  public start(printer: Printer, tokens: JavaTokenList): void {
    const startPrinter = printer;
    this.printer = printer;
    this.tokens = tokens;
    this.index = 0;
    this.newLineCount = 0;
    const lineNumber = this.searchLineNumber();
    requireValue(startPrinter).startLine(lineNumber);
  }

  public end(): void {
    requireValue(this.printer).endLine();
  }

  public visitBooleanConstantToken(token: BooleanConstantToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const keyword = token.getValue() ? "true" : "false";
    requireValue(printer).printKeyword(keyword);
    this.incrementIndex();
  }

  public visitCharacterConstantToken(token: CharacterConstantToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const constant = "'" + token.getCharacter() + "'";
    const ownerInternalName = token.getOwnerInternalName();
    requireValue(printer).printStringConstant(constant, ownerInternalName);
    this.incrementIndex();
  }

  public visitDeclarationToken(token: DeclarationToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const type = token.getType();
    const internalTypeName = token.getInternalTypeName();
    const name = token.getName();
    const descriptor = token.getDescriptor();
    requireValue(printer).printDeclaration(
      type,
      internalTypeName,
      name,
      descriptor,
    );
    this.incrementIndex();
  }

  public visitStartBlockToken(token: StartBlockToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const text = token.getText();
    requireValue(printer).printText(text);
    requireValue(this.printer).indent();
    if (token === StartBlockToken.START_RESOURCES_BLOCK) {
      requireValue(this.printer).indent();
    }
    this.incrementIndex();
  }

  public visitEndBlockToken(token: EndBlockToken): void {
    requireValue(this.printer).unindent();
    if (token === EndBlockToken.END_RESOURCES_BLOCK) {
      requireValue(this.printer).unindent();
    }
    this.prepareNewLine();
    const printer = this.printer;
    const text = token.getText();
    requireValue(printer).printText(text);
    this.incrementIndex();
  }

  public visitStartMarkerToken(token: StartMarkerToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const type = token.getType();
    requireValue(printer).startMarker(type);
    this.incrementIndex();
  }

  public visitEndMarkerToken(token: EndMarkerToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const type = token.getType();
    requireValue(printer).endMarker(type);
    this.incrementIndex();
  }

  public visitNewLineToken(token: NewLineToken): void {
    this.newLineCount = (this.newLineCount + token.getCount()) | 0;
    this.incrementIndex();
  }

  public visitKeywordToken(token: KeywordToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const keyword = token.getKeyword();
    requireValue(printer).printKeyword(keyword);
    this.incrementIndex();
  }

  public visitLineNumberToken(_token: LineNumberToken): void {
    this.incrementIndex();
  }

  public visitNumericConstantToken(token: NumericConstantToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const text = token.getText();
    requireValue(printer).printNumericConstant(text);
    this.incrementIndex();
  }

  public visitReferenceToken(token: ReferenceToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const type = token.getType();
    const internalTypeName = token.getInternalTypeName();
    const name = token.getName();
    const descriptor = token.getDescriptor();
    const ownerInternalName = token.getOwnerInternalName();
    requireValue(printer).printReference(
      type,
      internalTypeName,
      name,
      descriptor,
      ownerInternalName,
    );
    this.incrementIndex();
  }

  public visitStringConstantToken(token: StringConstantToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const constant = '"' + token.getText() + '"';
    const ownerInternalName = token.getOwnerInternalName();
    requireValue(printer).printStringConstant(constant, ownerInternalName);
    this.incrementIndex();
  }

  public visitTextToken(token: TextToken): void {
    this.prepareNewLine();
    const printer = this.printer;
    const text = token.getText();
    requireValue(printer).printText(text);
    this.incrementIndex();
  }

  protected prepareNewLine(): void {
    if (this.newLineCount > 0) {
      requireValue(this.printer).endLine();

      if (this.newLineCount > 2) {
        requireValue(this.printer).extraLine((this.newLineCount - 2) | 0);
        this.newLineCount = 2;
      }

      if (this.newLineCount > 1) {
        requireValue(this.printer).startLine(
          PrintTokenVisitor.UNKNOWN_LINE_NUMBER,
        );
        requireValue(this.printer).endLine();
      }

      const printer = this.printer;
      const lineNumber = this.searchLineNumber();
      requireValue(printer).startLine(lineNumber);
      this.newLineCount = 0;
    }
  }

  protected searchLineNumber(): number {
    this.searchLineNumberVisitor.reset();

    for (let i = this.index; i >= 0; i = (i - 1) | 0) {
      this.tokenAt(i).accept(this.searchLineNumberVisitor);

      if (
        this.searchLineNumberVisitor.lineNumber !==
        PrintTokenVisitor.UNKNOWN_LINE_NUMBER
      ) {
        return this.searchLineNumberVisitor.lineNumber;
      }
      if (this.searchLineNumberVisitor.newLineCounter > 0) {
        break;
      }
    }

    this.searchLineNumberVisitor.reset();

    const size = requireValue(this.tokens).size();

    for (let i = this.index; i < size; i = (i + 1) | 0) {
      this.tokenAt(i).accept(this.searchLineNumberVisitor);

      if (
        this.searchLineNumberVisitor.lineNumber !==
        PrintTokenVisitor.UNKNOWN_LINE_NUMBER
      ) {
        return this.searchLineNumberVisitor.lineNumber;
      }
      if (this.searchLineNumberVisitor.newLineCounter > 0) {
        break;
      }
    }

    return PrintTokenVisitor.UNKNOWN_LINE_NUMBER;
  }

  protected tokenAt(index: number): Token {
    return tokenValue(requireValue(this.tokens).get(index));
  }

  protected incrementIndex(): void {
    this.index = (this.index + 1) | 0;
  }
}
