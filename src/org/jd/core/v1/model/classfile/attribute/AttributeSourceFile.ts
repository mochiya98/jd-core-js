import type { Attribute } from "./Attribute.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.AttributeSourceFile. */
export class AttributeSourceFile implements Attribute {
  protected sourceFile: string | null;

  public constructor(sourceFile: string | null) {
    this.sourceFile = sourceFile;
  }

  public getSourceFile(): string | null {
    return this.sourceFile;
  }
}
