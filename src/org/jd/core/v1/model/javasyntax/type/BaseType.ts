/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Base } from "../../../util/Base.ts";
import type { Type } from "./Type.ts";
import type { TypeVisitable } from "./TypeVisitable.ts";

export interface BaseType<OuterTypeValue extends Type = Type>
  extends TypeVisitable,
    Base<Type> {
  isGenericType(): boolean;
  isInnerObjectType(): boolean;
  isObjectType(): boolean;
  isPrimitiveType(): boolean;
  isTypes(): boolean;
  getOuterType(): OuterTypeValue;
  getInternalName(): string;
}
