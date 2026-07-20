/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { Base } from "../../../util/Base.ts";
import type { ElementValuePair } from "./ElementValuePair.ts";
import type { Reference } from "./Reference.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";

export abstract class BaseElementValuePair
  extends Base<ElementValuePair>
  implements Reference
{
  public abstract accept(visitor: ReferenceVisitor): void;
}
