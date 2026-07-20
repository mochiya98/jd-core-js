/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ClassFile } from "../../../../../../model/classfile/ClassFile.ts";
import type { Method } from "../../../../../../model/classfile/Method.ts";
import type { BaseFormalParameter } from "../../../../../../model/javasyntax/declaration/BaseFormalParameter.ts";
import type { BaseStatement } from "../../../../../../model/javasyntax/statement/BaseStatement.ts";
import type { BaseType } from "../../../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../../../../../model/javasyntax/type/BaseTypeParameter.ts";
import type { Type } from "../../../../../../model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../../../../../model/javasyntax/type/TypeArgument.ts";
import type { ClassFileBodyDeclaration } from "./ClassFileBodyDeclaration.ts";
import type { ClassFileMemberDeclaration } from "./ClassFileMemberDeclaration.ts";

export interface ClassFileConstructorOrMethodDeclaration
  extends ClassFileMemberDeclaration
{
  getFlags(): number;
  setFlags(flags: number): void;

  getClassFile(): ClassFile | null;
  getMethod(): Method;
  getTypeParameters(): BaseTypeParameter | null;
  getParameterTypes(): BaseType | null;
  getReturnedType(): Type | null;
  getBodyDeclaration(): ClassFileBodyDeclaration | null;
  getBindings(): Map<string | null, TypeArgument | null> | null;
  getTypeBounds(): Map<string | null, BaseType | null> | null;
  setFormalParameters(formalParameters: BaseFormalParameter | null): void;
  getStatements(): BaseStatement | null;
  setStatements(statements: BaseStatement | null): void;
}
