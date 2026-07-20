/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Printer } from "../../api/printer/Printer.ts";
import type { Message } from "../../model/message/Message.ts";
import type { Processor } from "../../model/processor/Processor.ts";
import type { Token } from "../../model/token/Token.ts";
import { PrintTokenVisitor } from "./visitor/PrintTokenVisitor.ts";

interface JavaTokenList extends Iterable<unknown> {
  get(index: number): unknown;
  size(): number;
}

const printerMethods = [
  "start",
  "end",
  "printText",
  "printNumericConstant",
  "printStringConstant",
  "printKeyword",
  "printDeclaration",
  "printReference",
  "indent",
  "unindent",
  "startLine",
  "endLine",
  "extraLine",
  "startMarker",
  "endMarker",
] as const satisfies readonly (keyof Printer)[];

function javaException(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireValue<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaException("NullPointerException");
  }
  return value;
}

function printerHeader(value: unknown): Printer | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value !== "object" && typeof value !== "function") {
    throw javaException("ClassCastException");
  }

  const candidate = value as Record<PropertyKey, unknown>;
  for (const method of printerMethods) {
    if (typeof candidate[method] !== "function") {
      throw javaException("ClassCastException");
    }
  }

  return value as Printer;
}

function tokenList(value: unknown): JavaTokenList | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (
    (typeof value !== "object" && typeof value !== "function") ||
    typeof (value as Partial<JavaTokenList>).get !== "function" ||
    typeof (value as Partial<JavaTokenList>).size !== "function" ||
    typeof (value as Partial<JavaTokenList>)[Symbol.iterator] !== "function"
  ) {
    throw javaException("ClassCastException");
  }

  return value as JavaTokenList;
}

function intHeader(value: unknown): number {
  if (value === null || value === undefined) {
    throw javaException("NullPointerException");
  }
  if (typeof value !== "number") {
    throw javaException("ClassCastException");
  }
  return value | 0;
}

function tokenValue(value: unknown): Token {
  if (value === null || value === undefined) {
    throw javaException("NullPointerException");
  }

  if (
    (typeof value !== "object" && typeof value !== "function") ||
    typeof (value as Partial<Token>).accept !== "function"
  ) {
    throw javaException("ClassCastException");
  }

  return value as Token;
}

/** Port of org.jd.core.v1.service.writer.WriteTokenProcessor. */
export class WriteTokenProcessor implements Processor {
  public process(message: Message): void {
    if (message === null || message === undefined) {
      throw javaException("NullPointerException");
    }

    const printer = printerHeader(message.getHeader<unknown>("printer"));
    const tokens = tokenList(message.getBody<unknown>());
    const visitor = new PrintTokenVisitor();
    const maxLineNumber = intHeader(
      message.getHeader<unknown>("maxLineNumber"),
    );
    const majorVersion = intHeader(message.getHeader<unknown>("majorVersion"));
    const minorVersion = intHeader(message.getHeader<unknown>("minorVersion"));

    const activePrinter = requireValue(printer);
    activePrinter.start(maxLineNumber, majorVersion, minorVersion);
    visitor.start(activePrinter, tokens as JavaTokenList);

    for (const token of tokens as JavaTokenList) {
      tokenValue(token).accept(visitor);
    }

    visitor.end();
    activePrinter.end();
  }
}
