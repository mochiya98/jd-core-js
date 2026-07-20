/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Base } from "../../../util/Base.ts";
import type { Declaration } from "./Declaration.ts";
import type { DeclarationVisitor } from "./DeclarationVisitor.ts";
import type { FormalParameter } from "./FormalParameter.ts";

export abstract class BaseFormalParameter<
  FormalParameterValue extends Declaration = FormalParameter,
> extends Base<FormalParameterValue> implements Declaration {
  public abstract accept(visitor: DeclarationVisitor): void;
}
