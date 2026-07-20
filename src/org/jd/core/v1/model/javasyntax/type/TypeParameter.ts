/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Base } from "../../../util/Base.ts";
import type { BaseTypeParameter } from "./BaseTypeParameter.ts";
import type { TypeParameterVisitor } from "./TypeParameterVisitor.ts";

export class TypeParameter
  extends Base<TypeParameter>
  implements BaseTypeParameter<TypeParameter>
{
  protected identifier: string | null;

  public constructor(identifier: string | null) {
    super();
    this.identifier = identifier;
  }

  public getIdentifier(): string {
    return this.identifier as string;
  }

  public accept(visitor: TypeParameterVisitor): void {
    visitor.visitTypeParameter(this);
  }

  public override toString(): string {
    return `TypeParameter{identifier=${String(this.identifier)}}`;
  }
}
