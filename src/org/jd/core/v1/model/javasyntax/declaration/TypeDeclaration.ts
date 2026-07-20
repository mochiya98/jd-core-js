/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Reference } from "../reference/Reference.ts";
import { BaseMemberDeclaration } from "./BaseMemberDeclaration.ts";
import type { BaseTypeDeclaration } from "./BaseTypeDeclaration.ts";
import type { BodyDeclaration } from "./BodyDeclaration.ts";
import type { MemberDeclaration } from "./MemberDeclaration.ts";

export abstract class TypeDeclaration
  extends BaseMemberDeclaration
  implements BaseTypeDeclaration, MemberDeclaration
{
  protected annotationReferences: Reference | null;
  protected flags: number;
  protected internalTypeName: string | null;
  protected name: string | null;
  protected bodyDeclaration: BodyDeclaration | null;

  protected constructor(
    annotationReferences: Reference | null,
    flags: number,
    internalTypeName: string | null,
    name: string | null,
    bodyDeclaration: BodyDeclaration | null,
  ) {
    super();
    this.annotationReferences = annotationReferences;
    this.flags = flags | 0;
    this.internalTypeName = internalTypeName;
    this.name = name;
    this.bodyDeclaration = bodyDeclaration;
  }

  public getAnnotationReferences(): Reference | null {
    return this.annotationReferences;
  }

  public getFlags(): number {
    return this.flags;
  }

  public getInternalTypeName(): string | null {
    return this.internalTypeName;
  }

  public getName(): string | null {
    return this.name;
  }

  public getBodyDeclaration(): BodyDeclaration | null {
    return this.bodyDeclaration;
  }
}
