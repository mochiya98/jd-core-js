/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { BaseTypeParameter } from "./BaseTypeParameter.ts";

export interface TypeParameterVisitor<
  TypeParameterValue extends BaseTypeParameter = BaseTypeParameter,
  TypeParameterWithTypeBoundsValue extends BaseTypeParameter = BaseTypeParameter,
  TypeParametersValue extends BaseTypeParameter = BaseTypeParameter,
> {
  visitTypeParameter(parameter: TypeParameterValue): void;
  visitTypeParameterWithTypeBounds(
    parameter: TypeParameterWithTypeBoundsValue,
  ): void;
  visitTypeParameters(parameters: TypeParametersValue): void;
}
