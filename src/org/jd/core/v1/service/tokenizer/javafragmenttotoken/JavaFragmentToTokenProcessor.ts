/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { JavaFragment } from "../../../model/javafragment/JavaFragment.ts";
import type { Message } from "../../../model/message/Message.ts";
import type { Processor } from "../../../model/processor/Processor.ts";
import { TokenizeJavaFragmentVisitor } from "./visitor/TokenizeJavaFragmentVisitor.ts";

interface JavaList<E> extends Iterable<E> {
  size(): number;
}

function javaException(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function fragmentList(value: unknown): JavaList<unknown> | null {
  if (value === null) {
    return null;
  }

  if (
    (typeof value !== "object" && typeof value !== "function") ||
    typeof (value as Partial<JavaList<unknown>>).size !== "function" ||
    typeof (value as Partial<JavaList<unknown>>)[Symbol.iterator] !== "function"
  ) {
    throw javaException("ClassCastException");
  }

  return value as JavaList<unknown>;
}

function javaFragment(value: unknown): JavaFragment {
  if (value === null || value === undefined) {
    throw javaException("NullPointerException");
  }

  if (
    (typeof value !== "object" && typeof value !== "function") ||
    typeof (value as Partial<JavaFragment>).accept !== "function"
  ) {
    throw javaException("ClassCastException");
  }

  return value as JavaFragment;
}

/** Port of org.jd.core.v1.service.tokenizer.javafragmenttotoken.JavaFragmentToTokenProcessor. */
export class JavaFragmentToTokenProcessor implements Processor {
  public process(message: Message): void {
    if (message === null || message === undefined) {
      throw javaException("NullPointerException");
    }

    const fragments = fragmentList(message.getBody<unknown>());

    if (fragments === null) {
      throw javaException("NullPointerException");
    }

    const visitor = new TokenizeJavaFragmentVisitor(
      Math.imul(fragments.size(), 3),
    );

    for (const fragment of fragments) {
      javaFragment(fragment).accept(visitor);
    }

    message.setBody(visitor.getTokens());
  }
}
