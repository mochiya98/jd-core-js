/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DeclarationVisitor } from "./DeclarationVisitor.ts";

export const DeclarationFlag = {
  PUBLIC: 0x0001,
  PRIVATE: 0x0002,
  PROTECTED: 0x0004,
  STATIC: 0x0008,
  FINAL: 0x0010,
  SYNCHRONIZED: 0x0020,
  SUPER: 0x0020,
  OPEN: 0x0020,
  TRANSITIVE: 0x0020,
  VOLATILE: 0x0040,
  BRIDGE: 0x0040,
  STATIC_PHASE: 0x0040,
  TRANSIENT: 0x0080,
  VARARGS: 0x0080,
  NATIVE: 0x0100,
  INTERFACE: 0x0200,
  ANONYMOUS: 0x0200,
  ABSTRACT: 0x0400,
  STRICT: 0x0800,
  SYNTHETIC: 0x1000,
  ANNOTATION: 0x2000,
  ENUM: 0x4000,
  MODULE: 0x8000,
  MANDATED: 0x8000,
  DEFAULT: 0x10000,
} as const;

export type DeclarationFlag =
  (typeof DeclarationFlag)[keyof typeof DeclarationFlag];

export interface Declaration {
  accept(visitor: DeclarationVisitor): void;
}
