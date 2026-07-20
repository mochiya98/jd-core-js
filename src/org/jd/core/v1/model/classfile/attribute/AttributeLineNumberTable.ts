import type { Attribute } from "./Attribute.ts";
import type { LineNumber } from "./LineNumber.ts";

/** Port of org.jd.core.v1.model.classfile.attribute.AttributeLineNumberTable. */
export class AttributeLineNumberTable implements Attribute {
  protected lineNumberTable: (LineNumber | null)[] | null;

  public constructor(lineNumberTable: (LineNumber | null)[] | null) {
    this.lineNumberTable = lineNumberTable;
  }

  public getLineNumberTable(): (LineNumber | null)[] | null {
    return this.lineNumberTable;
  }
}
