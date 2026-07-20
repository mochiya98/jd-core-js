import type { Attribute } from "./Attribute.ts";
import type { MethodParameter } from "./MethodParameter.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.AttributeMethodParameters. */
export class AttributeMethodParameters implements Attribute {
  protected parameters: (MethodParameter | null)[] | null;

  public constructor(parameters: (MethodParameter | null)[] | null) {
    this.parameters = parameters;
  }

  public getParameters(): (MethodParameter | null)[] | null {
    return this.parameters;
  }
}
