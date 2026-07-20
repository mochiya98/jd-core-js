/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Loader } from "../../../api/loader/Loader.ts";
import { CompilationUnit } from "../../../model/javasyntax/CompilationUnit.ts";
import type { Message } from "../../../model/message/Message.ts";
import type { Processor } from "../../../model/processor/Processor.ts";
import { CompilationUnitVisitor } from "./visitor/CompilationUnitVisitor.ts";
import { SearchImportsVisitor } from "./visitor/SearchImportsVisitor.ts";

function javaException(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function loaderHeader(value: unknown): Loader | null {
  if (
    value !== null &&
    (typeof value !== "object" ||
      typeof (value as Partial<Loader>).canLoad !== "function" ||
      typeof (value as Partial<Loader>).load !== "function")
  ) {
    throw javaException("ClassCastException");
  }
  return value as Loader | null;
}

function stringHeader(value: unknown): string | null {
  if (value !== null && typeof value !== "string") {
    throw javaException("ClassCastException");
  }
  return value;
}

function intHeader(value: unknown): number {
  if (value === null) {
    throw javaException("NullPointerException");
  }
  if (typeof value !== "number") {
    throw javaException("ClassCastException");
  }
  return value | 0;
}

function compilationUnitBody(value: unknown): CompilationUnit | null {
  if (value !== null && !(value instanceof CompilationUnit)) {
    throw javaException("ClassCastException");
  }
  return value as CompilationUnit | null;
}

/** Port of org.jd.core.v1.service.fragmenter.javasyntaxtojavafragment.JavaSyntaxToJavaFragmentProcessor. */
export class JavaSyntaxToJavaFragmentProcessor implements Processor {
  public process(message: Message): void {
    const loader = loaderHeader(message.getHeader<unknown>("loader"));
    const mainInternalTypeName = stringHeader(
      message.getHeader<unknown>("mainInternalTypeName"),
    );
    const majorVersion = intHeader(message.getHeader<unknown>("majorVersion"));
    const compilationUnit = compilationUnitBody(message.getBody<unknown>());

    const importsVisitor = new SearchImportsVisitor(
      loader as Loader,
      mainInternalTypeName as string,
    );
    importsVisitor.visitCompilationUnit(compilationUnit as CompilationUnit);
    const importsFragment = importsVisitor.getImportsFragment();
    message.setHeader("maxLineNumber", importsVisitor.getMaxLineNumber());

    const visitor = new CompilationUnitVisitor(
      loader as Loader,
      mainInternalTypeName as string,
      majorVersion,
      importsFragment,
    );
    visitor.visitCompilationUnit(compilationUnit as CompilationUnit);
    message.setBody(visitor.getFragments());
  }
}
