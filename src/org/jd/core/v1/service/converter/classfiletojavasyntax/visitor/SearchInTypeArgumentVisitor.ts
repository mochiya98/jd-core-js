/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractTypeArgumentVisitor } from "../../../../model/javasyntax/type/AbstractTypeArgumentVisitor.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import type { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import type { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class SearchInTypeArgumentVisitor extends AbstractTypeArgumentVisitor {
  protected wildcardFound: boolean;
  protected wildcardSuperOrExtendsTypeFound: boolean;
  protected genericFound: boolean;

  public constructor() {
    super();
    this.wildcardFound = false;
    this.wildcardSuperOrExtendsTypeFound = false;
    this.genericFound = false;
    this.init();
  }

  public init(): void {
    this.wildcardFound = false;
    this.wildcardSuperOrExtendsTypeFound = false;
    this.genericFound = false;
  }

  public containsWildcard(): boolean {
    return this.wildcardFound;
  }

  public containsWildcardSuperOrExtendsType(): boolean {
    return this.wildcardSuperOrExtendsTypeFound;
  }

  public containsGeneric(): boolean {
    return this.genericFound;
  }

  public override visitWildcardTypeArgument(
    _type: WildcardTypeArgument,
  ): void {
    this.wildcardFound = true;
  }

  public override visitWildcardExtendsTypeArgument(
    type: WildcardExtendsTypeArgument,
  ): void {
    this.wildcardSuperOrExtendsTypeFound = true;
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    super.visitWildcardExtendsTypeArgument(type);
  }

  public override visitWildcardSuperTypeArgument(
    type: WildcardSuperTypeArgument,
  ): void {
    this.wildcardSuperOrExtendsTypeFound = true;
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }
    super.visitWildcardSuperTypeArgument(type);
  }

  public override visitGenericType(_type: GenericType): void {
    this.genericFound = true;
  }
}
