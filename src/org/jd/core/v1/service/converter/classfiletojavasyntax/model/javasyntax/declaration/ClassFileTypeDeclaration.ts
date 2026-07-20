/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BodyDeclaration } from "../../../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ClassFileMemberDeclaration } from "./ClassFileMemberDeclaration.ts";

export interface ClassFileTypeDeclaration extends ClassFileMemberDeclaration {
  getInternalTypeName(): string | null;

  getFirstLineNumber(): number;

  getBodyDeclaration(): BodyDeclaration | null;
}
