/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Base } from "../../../util/Base.ts";
import type { TypeParameterVisitable } from "./TypeParameterVisitable.ts";

export interface BaseTypeParameter<TypeParameterValue = unknown>
  extends TypeParameterVisitable,
    Base<TypeParameterValue> {}
